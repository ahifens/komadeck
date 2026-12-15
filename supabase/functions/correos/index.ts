// Correos automáticos de KomaDeck (Supabase Edge Function «correos»).
//
// - POST {type:"contacto", id}    → aviso al equipo + respuesta automática a quien escribe.
//                                   Lo llama el disparador de contact_messages (pg_net).
// - POST {type:"suscripcion", id} → email para confirmar la suscripción (doble opt-in).
//                                   Lo llama el disparador de newsletter_subscribers.
// - GET  ?a=confirmar&t=<token>   → confirma la suscripción y vuelve a la web.
// - GET  ?a=baja&t=<token>        → da de baja y vuelve a la web.
// - POST {type:"enviar", ...}     → envía una entrada del blog a los suscriptores confirmados.
// - POST {type:"enviar_post", id} → envía a la newsletter una entrada publicada del blog (una sola vez).
// - POST {type:"soporte", id}     → aviso al equipo de una consulta nueva (disparador de support_tickets).
// - POST {type:"responder", id, reply, status} → el equipo responde una consulta y el autor la recibe por email.
// - POST {type:"manual", ...}     → el equipo envía un correo a un email, a un artista o a todos los artistas.
// - POST {type:"evento", id}      → correo automático de la cola email_events (bienvenida, verificado, mes gratis).
//   «enviar», «enviar_post», «responder» y «manual» solo para cuentas de equipo (token de sesión en Authorization).
//   Los textos de los automáticos se editan en la gestión interna (tabla email_templates).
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

type Tpl = { subject: string; title: string | null; body: string; enabled: boolean };
async function tpl(ev: string): Promise<Tpl | null> {
  const { data } = await db.from("email_templates").select("subject, title, body, enabled").eq("auto_event", ev).maybeSingle();
  return data as Tpl | null;
}
const fill = (s: unknown, v: Record<string, unknown>) =>
  String(s ?? "").replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (k in v ? String(v[k] ?? "") : m));
const linkify = (h: string) => h.replace(/https:\/\/[^\s<]+/g, (u) => `<a href="${u}" style="color:#d6006e">${u}</a>`);
const textHtml = (t: string, v: Record<string, unknown>) =>
  fill(t, v).split(/\n{2,}/).map((x) => x.trim()).filter(Boolean).map((x) => P(linkify(esc(x)).replace(/\n/g, "<br>"))).join("");
const textPlain = (t: string, v: Record<string, unknown>) => fill(t, v).trim();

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

async function log(to: string, subject: string, status: "enviado" | "error", id?: string, by?: string, extra: Record<string, unknown> = {}) {
  await db.from("email_log").insert({ to_email: to, subject, kind: by ? "manual" : "auto", status, provider_id: id ?? null, sent_by: by ?? null, ...extra });
}


async function teamUser(req: Request) {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data: u } = await db.auth.getUser(jwt);
  if (!u?.user) return null;
  const { data: p } = await db.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
  return p?.role === "team" ? u.user : null;
}

async function emailOf(id: string) {
  const { data } = await db.auth.admin.getUserById(id);
  return data?.user?.email ?? null;
}

const CATS: Record<string, string> = { cuenta: "Mi cuenta", cobros: "Cobros y pagos", encargo: "Un encargo", web: "Mi web", otro: "Otro tema" };

/* ---------- Soporte: aviso al equipo ---------- */
async function soporte(id: string) {
  const { data: t } = await db.from("support_tickets")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", id).is("notified_at", null).select().maybeSingle();
  if (!t) return json({ ok: true, skipped: true });
  const ta = await tpl("soporte_aviso");
  if (ta && !ta.enabled) return json({ ok: true, skipped: "desactivado" });
  const { data: p } = await db.from("profiles").select("display_name, username, role").eq("id", t.author).maybeSingle();
  const mail = await emailOf(t.author);
  const who = `${p?.display_name ?? "Usuario"} (@${p?.username ?? "?"})`;
  const subject = fill(ta?.subject || "Consulta T-{{numero}}: {{asunto}}", { numero: t.number, asunto: t.subject }).slice(0, 140);
  try {
    const pid = await send({
      to: TEAM_TO,
      reply_to: mail ?? undefined,
      subject,
      html: layout(`Nueva consulta T-${t.number}`,
        `<table style="width:100%;border-collapse:collapse;font-size:15px;line-height:1.5;margin:0 0 20px">
<tr><td style="padding:6px 0;color:#6f6c80;width:90px">De</td><td style="padding:6px 0"><b>${esc(who)}</b>${p?.role === "artist" ? " · artista" : ""}</td></tr>
<tr><td style="padding:6px 0;color:#6f6c80">Email</td><td style="padding:6px 0">${esc(mail ?? "—")}</td></tr>
<tr><td style="padding:6px 0;color:#6f6c80">Tema</td><td style="padding:6px 0">${esc(CATS[t.category] ?? t.category)}</td></tr>
<tr><td style="padding:6px 0;color:#6f6c80">Asunto</td><td style="padding:6px 0">${esc(t.subject)}</td></tr>
</table>
<div style="background:#f8f9fa;border-radius:12px;padding:16px;font-size:15px;line-height:1.6;white-space:pre-wrap">${esc(t.message)}</div>
${SMALL("<br>Respóndela desde la gestión interna → Soporte, así queda guardada en su cuenta.")}`),
      text: `Nueva consulta T-${t.number}\n\nDe: ${who}\nEmail: ${mail ?? "—"}\nTema: ${CATS[t.category] ?? t.category}\nAsunto: ${t.subject}\n\n${t.message}\n\nRespóndela desde la gestión interna → Soporte.`,
    });
    await log(TEAM_TO, subject, "enviado", pid);
    return json({ ok: true });
  } catch (e) {
    await log(TEAM_TO, subject, "error");
    await db.from("support_tickets").update({ notified_at: null }).eq("id", id);
    return json({ ok: false, error: (e as Error).message }, 502);
  }
}

/* ---------- Soporte: respuesta del equipo ---------- */
async function responder(req: Request, b: Record<string, unknown>) {
  const me = await teamUser(req);
  if (!me) return json({ ok: false, error: "Solo el equipo puede responder consultas." }, 403);
  const id = String(b.id ?? "");
  const reply = String(b.reply ?? "").trim().slice(0, 4000);
  const status = ["abierto", "en curso", "resuelto"].includes(String(b.status)) ? String(b.status) : "resuelto";
  if (!UUID.test(id) || reply.length < 2) return json({ ok: false, error: "Escribe la respuesta." }, 400);
  const { data: t } = await db.from("support_tickets").select("id, number, author, subject").eq("id", id).maybeSingle();
  if (!t) return json({ ok: false, error: "Consulta no encontrada." }, 404);
  const to = await emailOf(t.author);
  if (!to) return json({ ok: false, error: "La cuenta no tiene email." }, 400);
  const tr = await tpl("soporte_respuesta"), v = { numero: t.number, asunto: t.subject };
  const subject = fill(tr?.subject || "Re: {{asunto}} [T-{{numero}}]", v).slice(0, 160);
  const title = fill(tr?.title || "Respuesta a tu consulta T-{{numero}}", v);
  const closing = tr ? tr.body : "Si necesitas algo más, responde a este correo o escríbenos desde tu cuenta.";
  try {
    const pid = await send({
      to,
      reply_to: "soporte@komadeck.art",
      subject,
      html: layout(esc(title),
        reply.split(/\n{2,}/).map((x) => P(esc(x).replace(/\n/g, "<br>"))).join("") +
        BTN(`${SITE}/#cuenta`, "Ver mis consultas") +
        (closing ? SMALL(linkify(esc(fill(closing, v))).replace(/\n/g, "<br>")) : "")),
      text: `${title}\n\n${reply}\n\nVer mis consultas: ${SITE}/#cuenta\n\n${closing ? fill(closing, v) + "\n\n" : ""}El equipo de KomaDeck`,
    });
    await db.from("support_tickets").update({ reply, status, replied_at: new Date().toISOString(), replied_by: me.id }).eq("id", id);
    await log(to, subject, "enviado", pid, me.id);
    return json({ ok: true });
  } catch (e) {
    await log(to, subject, "error", undefined, me.id);
    return json({ ok: false, error: (e as Error).message }, 502);
  }
}

/* ---------- Newsletter: entrada publicada del blog ---------- */
async function enviarPost(req: Request, b: Record<string, unknown>) {
  const me = await teamUser(req);
  if (!me) return json({ ok: false, error: "Solo el equipo puede enviar la newsletter." }, 403);
  const id = String(b.id ?? "");
  if (!UUID.test(id)) return json({ ok: false, error: "Entrada no válida." }, 400);
  const { data: post } = await db.from("blog_posts")
    .update({ newsletter_sent_at: new Date().toISOString() })
    .eq("id", id).eq("published", true).is("newsletter_sent_at", null).select().maybeSingle();
  if (!post) return json({ ok: false, error: "La entrada no está publicada o ya se envió." }, 409);
  const fake = new Request(req.url, { method: "POST", headers: req.headers });
  const r = await enviar(fake, { title: post.title, summary: post.excerpt || post.body.split(/\n{2,}/)[0], url: `${SITE}/academia/${post.slug}` });
  if (r.status !== 200) await db.from("blog_posts").update({ newsletter_sent_at: null }).eq("id", id);
  return r;
}

/* ---------- Contacto ---------- */
async function contacto(id: string) {
  // Reserva la fila: solo continúa si nadie la había avisado todavía.
  const { data: m } = await db.from("contact_messages")
    .update({ notified_at: new Date().toISOString() })
    .eq("id", id).is("notified_at", null).select().maybeSingle();
  if (!m) return json({ ok: true, skipped: true });

  const [ta, tr] = await Promise.all([tpl("contacto_aviso"), tpl("contacto_respuesta")]);
  const vc = { nombre: m.name };
  const fecha = new Date(m.created_at).toLocaleString("es-ES", { timeZone: "Europe/Madrid", dateStyle: "long", timeStyle: "short" });
  const subjTeam = fill(ta?.subject || "Nuevo mensaje de contacto: {{nombre}}", vc).slice(0, 120);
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
  const uBody = tr ? tr.body : "Hemos recibido tu mensaje y ya lo tiene el equipo de KomaDeck.\n\nTe responderemos en un máximo de 12 horas a este mismo email.";
  const uTitle = fill(tr?.title || "¡Gracias por escribirnos!", vc);
  const user: Mail = {
    to: m.email,
    reply_to: "soporte@komadeck.art",
    subject: fill(tr?.subject || "Hemos recibido tu mensaje", vc).slice(0, 160),
    html: layout(esc(uTitle),
      textHtml(uBody, vc) +
      SMALL("Si quieres añadir algo, responde a este correo.") +
      SMALL("Si no has escrito tú a KomaDeck, ignora este email.")),
    text: `${uTitle}\n\n${textPlain(uBody, vc)}\n\nSi quieres añadir algo, responde a este correo.\nSi no has escrito tú a KomaDeck, ignora este email.\n\nKomaDeck · komadeck.art`,
  };
  const out: Record<string, string> = {};
  const list: [string, Mail][] = [];
  if (ta && !ta.enabled) out.equipo = "desactivado"; else list.push(["equipo", team]);
  if (tr && !tr.enabled) out.remitente = "desactivado"; else list.push(["remitente", user]);
  for (const [k, mail] of list) {
    try { const pid = await send(mail); await log(mail.to, mail.subject, "enviado", pid); out[k] = "enviado"; }
    catch (e) { await log(mail.to, mail.subject, "error"); out[k] = String((e as Error).message); }
  }
  const okTeam = out.equipo === "enviado" || out.equipo === "desactivado";
  if (!okTeam) await db.from("contact_messages").update({ notified_at: null }).eq("id", id);
  return json({ ok: okTeam, ...out });
}

/* ---------- Newsletter: confirmación ---------- */
async function suscripcion(id: string) {
  const { data: s } = await db.from("newsletter_subscribers")
    .update({ confirm_sent_at: new Date().toISOString() })
    .eq("id", id).eq("status", "pendiente").is("confirm_sent_at", null).select().maybeSingle();
  if (!s) return json({ ok: true, skipped: true });
  const url = `${FN_URL}?a=confirmar&t=${s.token}`;
  const ts = await tpl("suscripcion");
  const subject = (ts?.subject || "Confirma tu suscripción a la newsletter de KomaDeck").slice(0, 160);
  const sTitle = ts?.title || "Confirma tu suscripción";
  const sBody = ts?.body || "Pulsa el botón para empezar a recibir las novedades de KomaDeck.";
  try {
    const pid = await send({
      to: s.email,
      subject,
      html: layout(esc(sTitle),
        textHtml(sBody, {}) +
        BTN(url, "Confirmar suscripción") +
        SMALL(`Si el botón no funciona, copia este enlace en el navegador:<br><a href="${url}" style="color:#d6006e;word-break:break-all">${url}</a>`) +
        SMALL("<br>Si no te has suscrito tú, ignora este email: no te enviaremos nada más.")),
      text: `${sTitle}\n\n${textPlain(sBody, {})}\n${url}\n\nSi no te has suscrito tú, ignora este email: no te enviaremos nada más.`,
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

  const tn = await tpl("newsletter_entrada");
  const subject = ((test ? "[Prueba] " : "") + fill(tn?.subject || "Novedades de KomaDeck: {{titulo}}", { titulo: title })).slice(0, 180);
  const btn = (tn?.body || "Leer en la Academia").trim().slice(0, 60);
  const mails: Mail[] = subs.map((s) => {
    const baja = `${FN_URL}?a=baja&t=${s.token}`;
    return {
      to: s.email,
      subject,
      headers: { "List-Unsubscribe": `<${baja}>` },
      html: layout(esc(title),
        summary.split(/\n{2,}/).map((x) => P(esc(x).replace(/\n/g, "<br>"))).join("") + BTN(esc(link), esc(btn)),
        `<br>Recibes este email porque te suscribiste a la newsletter de KomaDeck. <a href="${baja}" style="color:#9d9ca3">Darme de baja</a>`),
      text: `${title}\n\n${summary}\n\n${btn}: ${link}\n\n—\nRecibes este email porque te suscribiste a la newsletter de KomaDeck.\nDarte de baja: ${baja}`,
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

/* ---------- Automáticos de la cola (bienvenida, verificado, mes gratis) ---------- */
async function evento(id: string) {
  const { data: e } = await db.from("email_events")
    .update({ sent_at: new Date().toISOString() }).eq("id", id).is("sent_at", null).select().maybeSingle();
  if (!e) return json({ ok: true, skipped: true });
  const t = await tpl(e.event);
  if (!t || !t.enabled) return json({ ok: true, skipped: "desactivado" });

  let artist = "", v: Record<string, unknown> = {}, btn: [string, string] = [`${SITE}/#cuenta`, "Ir a mi cuenta"];
  if (e.event === "artist_signup" || e.event === "artist_verified") artist = e.ref;
  else if (e.event === "free_month") {
    const { data: l } = await db.from("points_ledger").select("artist").eq("id", Number(e.ref)).maybeSingle();
    artist = l?.artist ?? "";
  } else return json({ ok: true, skipped: "sin uso" });
  if (!UUID.test(artist)) return json({ ok: true, skipped: true });

  const { data: p } = await db.from("profiles").select("display_name, username, role, suspended").eq("id", artist).maybeSingle();
  if (!p || p.role !== "artist" || p.suspended) return json({ ok: true, skipped: "no es artista" });
  const to = await emailOf(artist);
  if (!to) return json({ ok: true, skipped: "sin email" });
  v = { nombre: p.display_name || p.username };
  if (e.event === "artist_verified") {
    const { data: site } = await db.from("sites").select("slug, published").eq("owner", artist).maybeSingle();
    v.enlace_web = site?.published ? `${SITE}/#web-${site.slug}` : `${SITE}/#cuenta`;
    if (site?.published) btn = [String(v.enlace_web), "Ver mi web"];
  }
  if (e.event === "free_month") {
    const { data: rows } = await db.from("points_ledger").select("points").eq("artist", artist);
    v.puntos = (rows ?? []).reduce((a, r) => a + (r.points ?? 0), 0);
  }
  const subject = fill(t.subject, v).slice(0, 160), title = fill(t.title || t.subject, v);
  try {
    const pid = await send({
      to, reply_to: "hola@komadeck.art", subject,
      html: layout(esc(title), textHtml(t.body, v) + BTN(btn[0], btn[1])),
      text: `${textPlain(t.body, v)}\n\n${btn[1]}: ${btn[0]}`,
    });
    await log(to, subject, "enviado", pid, undefined, { to_profile: artist });
    return json({ ok: true });
  } catch (err) {
    await log(to, subject, "error", undefined, undefined, { to_profile: artist });
    await db.from("email_events").update({ sent_at: null }).eq("id", id);
    return json({ ok: false, error: (err as Error).message }, 502);
  }
}

/* ---------- Correo escrito desde la gestión interna (solo equipo) ---------- */
const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
async function manual(req: Request, b: Record<string, unknown>) {
  const me = await teamUser(req);
  if (!me) return json({ ok: false, error: "Solo el equipo puede enviar correos." }, 403);
  const mode = String(b.to ?? "");
  const subject0 = String(b.subject ?? "").trim().slice(0, 160);
  const body = String(b.body ?? "").trim().slice(0, 8000);
  const test = b.test === true;
  const tplId = UUID.test(String(b.template_id ?? "")) ? String(b.template_id) : null;
  if (subject0.length < 2 || body.length < 2) return json({ ok: false, error: "Escribe el asunto y el texto." }, 400);

  let rec: { email: string; nombre: string; id?: string }[] = [];
  if (mode === "email") {
    const email = String(b.email ?? "").trim().toLowerCase();
    if (!MAIL_RE.test(email)) return json({ ok: false, error: "Revisa el email del destinatario." }, 400);
    rec = [{ email, nombre: String(b.nombre ?? "").trim().slice(0, 80) }];
  } else if (mode === "artista" || mode === "verificados" || mode === "artistas") {
    let q = db.from("profiles").select("id, display_name, username").eq("role", "artist").eq("suspended", false);
    if (mode === "artista") { if (!UUID.test(String(b.artist ?? ""))) return json({ ok: false, error: "Elige un artista." }, 400); q = q.eq("id", String(b.artist)); }
    if (mode === "verificados") q = q.eq("verified", true);
    const { data } = await q.limit(200);
    for (const p of data ?? []) { const e = await emailOf(p.id); if (e) rec.push({ email: e, nombre: p.display_name || p.username, id: p.id }); }
  } else return json({ ok: false, error: "Elige a quién se envía." }, 400);
  if (!rec.length) return json({ ok: false, error: "No hay destinatarios con email." }, 400);
  if (rec.length > 90) return json({ ok: false, error: `Son ${rec.length} destinatarios y el plan gratuito de Resend permite 100 correos al día. Envíalo por partes.` }, 400);
  if (test) rec = [{ email: TEAM_TO, nombre: rec.length === 1 ? rec[0].nombre : "Equipo" }];

  const mails: Mail[] = rec.map((r) => {
    const v = { nombre: r.nombre || "" };
    const subject = (test ? "[Prueba] " : "") + fill(subject0, v);
    return { to: r.email, reply_to: "hola@komadeck.art", subject,
      html: layout(esc(fill(subject0, v)), textHtml(body, v)), text: `${textPlain(body, v)}\n\nKomaDeck · komadeck.art` };
  });
  try {
    const ids = mails.length === 1 ? [await send(mails[0])] : await sendBatch(mails);
    for (let i = 0; i < mails.length; i++) {
      await log(mails[i].to, mails[i].subject, "enviado", ids[i], me.id, { to_profile: test ? null : rec[i].id ?? null, template_id: tplId });
    }
    return json({ ok: true, enviados: mails.length, prueba: test });
  } catch (err) {
    await log(test ? TEAM_TO : `${mails.length} destinatarios`, mails[0].subject, "error", undefined, me.id, { template_id: tplId });
    return json({ ok: false, error: (err as Error).message }, 502);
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
    if (b.type === "enviar_post") return await enviarPost(req, b);
    if (b.type === "soporte" && UUID.test(id)) return await soporte(id);
    if (b.type === "responder") return await responder(req, b);
    if (b.type === "manual") return await manual(req, b);
    if (b.type === "evento" && UUID.test(id)) return await evento(id);
    return json({ ok: false, error: "Petición no válida" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Error interno" }, 500);
  }
});
