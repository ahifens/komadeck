// Correos automáticos de KomaDeck (Supabase Edge Function «correos»).
//
// - POST {type:"contacto", id}    → aviso al equipo + respuesta automática a quien escribe.
//                                   Lo llama el disparador de contact_messages (pg_net).
// - POST {type:"suscripcion", id} → email para confirmar la suscripción (doble opt-in).
//                                   Lo llama el disparador de newsletter_subscribers.
// - GET  ?a=confirmar&t=<token>   → confirma la suscripción y vuelve a la web.
// - GET  ?a=baja&t=<token>        → da de baja y vuelve a la web.
// - POST {type:"enviar", ...}     → envía una entrada del blog a los suscriptores confirmados.
//                                   Solo cuentas de equipo (token de sesión en Authorization).
//
// Los avisos de contacto y suscripción solo se envían una vez por fila (notified_at /
// confirm_sent_at), así que llamar a la función con un id no permite reenviar nada.
// Secretos: RESEND_API_KEY (Resend). SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los pone Supabase.

import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://komadeck.art";
const FROM = "KomaDeck <hola@komadeck.art>";
const TEAM_TO = "equipo@komadeck.art";
const FN_URL = `${Deno.env.get("SUPABASE_URL")}/functions/v1/correos`;
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const back = (hash: string) => new Response(null, { status: 302, headers: { Location: `${SITE}/#${hash}` } });

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function layout(title: string, body: string, foot = "") {
  return `<div style="background:#f8f9fa;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#140e2e">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:20px;padding:32px;border:1px solid #efeffa">
<p style="margin:0 0 24px"><img src="https://komadeck.art/img/logo-email.png" width="144" height="40" alt="KomaDeck" style="display:block;border:0;width:144px;height:40px"></p>
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.2">${title}</h1>
${body}
</div>
<p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.6;color:#9d9ca3;text-align:center">KomaDeck · <a href="${SITE}" style="color:#9d9ca3">komadeck.art</a> · hola@komadeck.art${foot}</p>
</div>`;
}
const P = (t: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#4a4760">${t}</p>`;
const BTN = (href: string, t: string) =>
  `<p style="margin:8px 0 24px"><a href="${href}" style="display:inline-block;background:#ff2e93;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px">${t}</a></p>`;
const SMALL = (t: string) => `<p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#6f6c80">${t}</p>`;

type Mail = { to: string; subject: string; html: string; text: string; reply_to?: string; headers?: Record<string, string> };

async function send(m: Mail) {
  if (!RESEND) throw new Error("Falta el secreto RESEND_API_KEY");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, ...m }),
  });
  const b = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Resend ${r.status}: ${b?.message ?? "error"}`);
  return b.id as string;
}

async function sendBatch(list: Mail[]) {
  const ids: string[] = [];
  for (let i = 0; i < list.length; i += 100) {
    const r = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
      body: JSON.stringify(list.slice(i, i + 100).map((m) => ({ from: FROM, ...m }))),
    });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Resend ${r.status}: ${b?.message ?? "error"}`);
    for (const x of b.data ?? []) ids.push(x.id);
  }
  return ids;
}

async function log(to: string, subject: string, status: "enviado" | "error", id?: string, by?: string) {
  await db.from("email_log").insert({ to_email: to, subject, kind: by ? "manual" : "auto", status, provider_id: id ?? null, sent_by: by ?? null });
}

/* ---------- Contacto ---------- */
async function contacto(id: string) {
  // Reserva la fila: solo continúa si nadie la había avisado todavía.
  const { data: m } = await db.from("contact_messages")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", id).is("notified_at", null).select().maybeSingle();
  if (!m) return json({ ok: true, skipped: true });

  const fecha = new Date(m.created_at).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "long", timeStyle: "short" });
  const subjTeam = `Nuevo mensaje de contacto: ${m.name}`.slice(0, 120);
  const team: Mail = {
    to: TEAM_TO,
    reply_to: m.email,
    subject: subjTeam,
    html: layout("Nuevo mensaje desde la web",
      `<table style="width:100%;border-collapse:collapse;font-size:15px;line-height:1.5;margin:0 0 20px">
<tr><td style="padding:6px 0;color:#6f6c80;width:90px">Nombre</td><td style="padding:6px 0"><b>${esc(m.name)}</b></td></tr>
<tr><td style="padding:6px 0;color:#6f6c80">Email</td><td style="padding:6px 0">${esc(m.email)}</td></tr>
<tr><td style="padding:6px 0;color:#6f6c80">Perfil</td><td style="padding:6px 0">${esc(m.profile || "Sin indicar")}</td></tr>
<tr><td style="padding:6px 0;color:#6f6c80">Fecha</td><td style="padding:6px 0">${esc(fecha)}</td></tr>
</table>
<div style="background:#f8f9fa;border-radius:12px;padding:16px;font-size:15px;line-height:1.6;white-space:pre-wrap">${esc(m.message)}</div>
${SMALL(`<br>Responde a este correo para contestar directamente a ${esc(m.name)}.`)}`),
    text: `Nuevo mensaje desde la web\n\nNombre: ${m.name}\nEmail: ${m.email}\nPerfil: ${m.profile || "Sin indicar"}\nFecha: ${fecha}\n\n${m.message}\n\nResponde a este correo para contestar directamente.`,
  };
  // La respuesta automática no repite nada de lo escrito en el formulario.
  const subjUser = "Hemos recibido tu mensaje";
  const user: Mail = {
    to: m.email,
    reply_to: "soporte@komadeck.art",
    subject: subjUser,
    html: layout("¡Gracias por escribirnos!",
      P("Hemos recibido tu mensaje y ya lo tiene el equipo de KomaDeck.") +
      P("Te responderemos en un máximo de 12 horas a este mismo email.") +
      SMALL("Si quieres añadir algo, responde a este correo.") +
      SMALL("Si no has escrito tú a KomaDeck, ignora este email.")),
    text: "¡Gracias por escribirnos!\n\nHemos recibido tu mensaje y ya lo tiene el equipo de KomaDeck. Te responderemos en un máximo de 12 horas a este mismo email.\n\nSi quieres añadir algo, responde a este correo.\nSi no has escrito tú a KomaDeck, ignora este email.\n\nKomaDeck · komadeck.art",
  };
  const out: Record<string, string> = {};
  for (const [k, mail] of [["equipo", team], ["remitente", user]] as const) {
    try { const pid = await send(mail); await log(mail.to, mail.subject, "enviado", pid); out[k] = "enviado"; }
    catch (e) { await log(mail.to, mail.subject, "error"); out[k] = String((e as Error).message); }
  }
  if (out.equipo !== "enviado") await db.from("contact_messages").update({ notified_at: null }).eq("id", id);
  return json({ ok: out.equipo === "enviado", ...out });
}

/* ---------- Newsletter: confirmación ---------- */
async function suscripcion(id: string) {
  const { data: s } = await db.from("newsletter_subscribers")
    .update({ confirm_sent_at: new Date().toISOString() })
    .eq("id", id).eq("status", "pendiente").is("confirm_sent_at", null).select().maybeSingle();
  if (!s) return json({ ok: true, skipped: true });
  const url = `${FN_URL}?a=confirmar&t=${s.token}`;
  const subject = "Confirma tu suscripción a la newsletter de KomaDeck";
  try {
    const pid = await send({
      to: s.email,
      subject,
      html: layout("Confirma tu suscripción",
        P("Pulsa el botón para empezar a recibir las novedades del blog de KomaDeck.") +
        BTN(url, "Confirmar suscripción") +
        SMALL(`Si el botón no funciona, copia este enlace en el navegador:<br><a href="${url}" style="color:#d6006e;word-break:break-all">${url}</a>`) +
        SMALL("<br>Si no te has suscrito tú, ignora este email: no te enviaremos nada más.")),
      text: `Confirma tu suscripción a la newsletter de KomaDeck:\n${url}\n\nSi no te has suscrito tú, ignora este email: no te enviaremos nada más.`,
    });
    await log(s.email, subject, "enviado", pid);
    return json({ ok: true });
  } catch (e) {
    await log(s.email, subject, "error");
    await db.from("newsletter_subscribers").update({ confirm_sent_at: null }).eq("id", id);
    return json({ ok: false, error: (e as Error).message }, 502);
  }
}

/* ---------- Newsletter: confirmar / baja (enlaces de los emails) ---------- */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function enlace(a: string, t: string) {
  if (!UUID.test(t)) return back("newsletter-error");
  if (a === "confirmar") {
    const { data } = await db.from("newsletter_subscribers")
      .update({ status: "confirmado", confirmed_at: new Date().toISOString() })
      .eq("token", t).eq("status", "pendiente").select("id").maybeSingle();
    if (data) return back("newsletter-ok");
    const { data: s } = await db.from("newsletter_subscribers").select("status").eq("token", t).maybeSingle();
    return back(s?.status === "confirmado" ? "newsletter-ok" : "newsletter-error");
  }
  if (a === "baja") {
    const { data: s } = await db.from("newsletter_subscribers").select("id").eq("token", t).maybeSingle();
    if (!s) return back("newsletter-error");
    await db.from("newsletter_subscribers")
      .update({ status: "baja", unsubscribed_at: new Date().toISOString() }).eq("id", s.id).neq("status", "baja");
    return back("newsletter-baja");
  }
  return back("newsletter-error");
}

/* ---------- Newsletter: enviar entrada (solo equipo) ---------- */
async function enviar(req: Request, b: Record<string, unknown>) {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(jwt);
  if (!u?.user) return json({ ok: false, error: "Inicia sesión con la cuenta de equipo." }, 401);
  const { data: p } = await db.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
  if (p?.role !== "team") return json({ ok: false, error: "Solo el equipo puede enviar la newsletter." }, 403);

  const title = String(b.title ?? "").trim().slice(0, 140);
  const summary = String(b.summary ?? "").trim().slice(0, 1200);
  const link = String(b.url ?? "").trim();
  if (!title || !summary) return json({ ok: false, error: "Falta el título o el resumen." }, 400);
  if (!/^https:\/\/(www\.)?komadeck\.art\//.test(link)) return json({ ok: false, error: "El enlace tiene que ser de komadeck.art." }, 400);
  const test = b.test === true;

  let subs: { email: string; token: string }[] = [];
  if (test) subs = [{ email: TEAM_TO, token: "00000000-0000-0000-0000-000000000000" }];
  else {
    const { data } = await db.from("newsletter_subscribers").select("email,token").eq("status", "confirmado");
    subs = data ?? [];
  }
  if (!subs.length) return json({ ok: false, error: "Todavía no hay suscriptores confirmados." }, 400);

  const subject = (test ? "[Prueba] " : "") + `Novedades de KomaDeck: ${title}`;
  const mails: Mail[] = subs.map((s) => {
    const baja = `${FN_URL}?a=baja&t=${s.token}`;
    return {
      to: s.email,
      subject,
      headers: { "List-Unsubscribe": `<${baja}>` },
      html: layout(esc(title),
        summary.split(/\n{2,}/).map((x) => P(esc(x).replace(/\n/g, "<br>"))).join("") + BTN(esc(link), "Leer en el blog"),
        `<br>Recibes este email porque te suscribiste a la newsletter de KomaDeck. <a href="${baja}" style="color:#9d9ca3">Darme de baja</a>`),
      text: `${title}\n\n${summary}\n\nLeer en el blog: ${link}\n\n—\nRecibes este email porque te suscribiste a la newsletter de KomaDeck.\nDarte de baja: ${baja}`,
    };
  });
  try {
    const ids = await sendBatch(mails);
    await log(test ? TEAM_TO : `${subs.length} suscriptores`, subject, "enviado", ids[0], u.user.id);
    return json({ ok: true, enviados: subs.length, prueba: test });
  } catch (e) {
    await log(test ? TEAM_TO : `${subs.length} suscriptores`, subject, "error", undefined, u.user.id);
    return json({ ok: false, error: (e as Error).message }, 502);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method === "GET") {
      const q = new URL(req.url).searchParams;
      return await enlace(q.get("a") ?? "", q.get("t") ?? "");
    }
    if (req.method !== "POST") return json({ ok: false }, 405);
    const b = await req.json().catch(() => ({}));
    const id = String(b.id ?? "");
    if (b.type === "contacto" && UUID.test(id)) return await contacto(id);
    if (b.type === "suscripcion" && UUID.test(id)) return await suscripcion(id);
    if (b.type === "enviar") return await enviar(req, b);
    return json({ ok: false, error: "Petición no válida" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Error interno" }, 500);
  }
});
