// Pagos de KomaDeck con Stripe Connect (Supabase Edge Function «pagos»).
// Modo de pruebas o real según la clave STRIPE_SECRET_KEY (sk_test_… o sk_live_…).
//
// POST {action:"onboard"}               → artista: crea su cuenta de cobro y devuelve el enlace de alta de Stripe.
// POST {action:"status"}                → artista: estado de su cuenta de cobro.
// POST {action:"checkout", milestoneId} → cliente: crea el pago de un hito (devuelve clientSecret).
// POST {action:"release",  milestoneId} → cliente que pagó o equipo: transfiere el 93 % al artista.
// GET  ?config=1                        → clave pública de Stripe y si estamos en modo de pruebas.
//
// El dinero entra en el saldo de KomaDeck (Separate Charges and Transfers) y se queda
// retenido hasta que el cliente aprueba el hito. El importe sale SIEMPRE de la base de datos.
// Secretos: STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY.

import Stripe from "npm:stripe@23.3.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { FeeError, splitSale } from "./fees.ts";

const SITE = "https://komadeck.art";
const SK = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const PK = Deno.env.get("STRIPE_PUBLISHABLE_KEY") ?? "";
const stripe = new Stripe(SK || "sk_test_missing", {
  httpClient: Stripe.createFetchHttpClient(),
  appInfo: { name: "KomaDeck" },
});
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const fail = (s: number, code: string, message: string) => json({ error: { code, message } }, s);

async function userFrom(req: Request) {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await db.auth.getUser(jwt);
  return data?.user ?? null;
}

/* ---------- Alta del artista en Stripe Connect ---------- */
async function onboard(user: { id: string; email?: string }) {
  const { data: p } = await db.from("profiles")
    .select("id, role, stripe_account_id, tax_country").eq("id", user.id).single();
  if (!p || p.role !== "artist") return fail(403, "FORBIDDEN", "Solo las cuentas de artista pueden activar los cobros.");
  let acct = p.stripe_account_id as string | null;
  if (!acct) {
    const a = await stripe.accounts.create({
      type: "express",
      country: p.tax_country ?? "ES",
      email: user.email,
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      business_profile: { product_description: "Ilustración y artesanía por encargo en KomaDeck", url: SITE },
      metadata: { profile_id: p.id },
    }, { idempotencyKey: `acct_${p.id}` });
    acct = a.id;
    await db.from("profiles").update({ stripe_account_id: acct }).eq("id", p.id);
  }
  const link = await stripe.accountLinks.create({
    account: acct,
    type: "account_onboarding",
    refresh_url: `${SITE}/#cobros-reintentar`,
    return_url: `${SITE}/#cobros-listo`,
  });
  return json({ url: link.url });
}

async function status(user: { id: string }) {
  const { data: p } = await db.from("profiles").select("role, stripe_account_id, payouts_enabled").eq("id", user.id).single();
  if (!p?.stripe_account_id) return json({ state: "sin_cuenta", test: SK.startsWith("sk_test_") });
  const a = await stripe.accounts.retrieve(p.stripe_account_id);
  const ready = Boolean(a.payouts_enabled && a.capabilities?.transfers === "active");
  if (ready !== p.payouts_enabled) await db.from("profiles").update({ payouts_enabled: ready }).eq("id", user.id);
  return json({
    state: ready ? "activa" : a.details_submitted ? "en_revision" : "incompleta",
    test: SK.startsWith("sk_test_"),
  });
}

/* ---------- Pago de un hito ---------- */
async function checkout(user: { id: string }, milestoneId: string) {
  const { data: m } = await db.from("milestones")
    .select("id, commission_id, title, amount_cents, status").eq("id", milestoneId).maybeSingle();
  if (!m) return fail(404, "NOT_FOUND", "Hito no encontrado.");
  const { data: c } = await db.from("commissions")
    .select("id, client, artist, status, title").eq("id", m.commission_id).single();
  if (!c || c.client !== user.id) return fail(403, "FORBIDDEN", "Este encargo no es tuyo.");
  if (c.status !== "en_curso") return fail(409, "COMMISSION_NOT_ACTIVE", "El encargo no está en curso.");
  if (m.status !== "pendiente") return fail(409, "ALREADY_PAID", "Este hito ya está pagado.");

  const { data: seller } = await db.from("profiles")
    .select("id, stripe_account_id, payouts_enabled, fee_bps, suspended").eq("id", c.artist).single();
  if (!seller?.stripe_account_id || !seller.payouts_enabled || seller.suspended) {
    return fail(409, "SELLER_NOT_READY", "El artista todavía no puede recibir pagos.");
  }

  let split;
  try { split = splitSale(m.amount_cents, seller.fee_bps); }
  catch (e) { if (e instanceof FeeError) return fail(422, e.code, e.message); throw e; }

  const { data: live } = await db.from("transactions")
    .select("id, status, total_amount, stripe_payment_intent_id")
    .eq("milestone_id", m.id).not("status", "in", "(failed,canceled)").maybeSingle();
  if (live) {
    if (live.status !== "pending" || !live.stripe_payment_intent_id) return fail(409, "ALREADY_PAID", "Este hito ya tiene un pago.");
    const pi = await stripe.paymentIntents.retrieve(live.stripe_payment_intent_id);
    if (live.total_amount === split.total_amount && pi.status !== "canceled" && pi.status !== "succeeded") {
      return json({ transactionId: live.id, clientSecret: pi.client_secret, amount: split.total_amount });
    }
    if (pi.status !== "canceled" && pi.status !== "succeeded") await stripe.paymentIntents.cancel(pi.id);
    await db.from("transactions").update({ status: "canceled" }).eq("id", live.id);
  }

  const group = `milestone_${m.id}`;
  const { data: tx, error } = await db.from("transactions").insert({
    milestone_id: m.id, commission_id: c.id, seller: seller.id, buyer: user.id,
    gateway: "stripe", currency: "eur", status: "pending", ...split, transfer_group: group,
  }).select("id").single();
  if (error || !tx) {
    if (error?.code === "23505") return fail(409, "IN_PROGRESS", "Ya hay un pago en curso para este hito.");
    throw error;
  }
  try {
    const pi = await stripe.paymentIntents.create({
      amount: split.total_amount,
      currency: "eur",
      allowed_payment_method_types: ["card"], // tarjeta, Apple Pay y Google Pay: tarifa conocida para el cálculo del margen
      transfer_group: group,
      description: `KomaDeck · ${c.title} · ${m.title}`,
      metadata: { transaction_id: tx.id, milestone_id: m.id, commission_id: c.id },
    }, { idempotencyKey: `pi_${tx.id}` });
    await db.from("transactions").update({ stripe_payment_intent_id: pi.id }).eq("id", tx.id);
    return json({ transactionId: tx.id, clientSecret: pi.client_secret, amount: split.total_amount });
  } catch (e) {
    await db.from("transactions").update({ status: "failed" }).eq("id", tx.id);
    throw e;
  }
}

/* ---------- Liberar el pago al artista ---------- */
async function release(user: { id: string }, milestoneId: string) {
  const { data: tx } = await db.from("transactions")
    .select("id, status, buyer, seller, seller_payout, stripe_charge_id, stripe_transfer_id, transfer_group, milestone_id")
    .eq("milestone_id", milestoneId).eq("gateway", "stripe").not("status", "in", "(failed,canceled)").maybeSingle();
  if (!tx) return fail(404, "NOT_FOUND", "Este hito no tiene un pago.");
  const { data: me } = await db.from("profiles").select("role").eq("id", user.id).single();
  if (tx.buyer !== user.id && me?.role !== "team") return fail(403, "FORBIDDEN", "No puedes liberar este pago.");
  if (tx.status === "transferred") return json({ ok: true, transferId: tx.stripe_transfer_id });
  if (tx.status !== "succeeded" || !tx.stripe_charge_id) return fail(409, "NOT_RELEASABLE", "El pago no está disponible para liberar.");

  const { data: seller } = await db.from("profiles").select("stripe_account_id, payouts_enabled").eq("id", tx.seller).single();
  if (!seller?.stripe_account_id || !seller.payouts_enabled) return fail(409, "SELLER_NOT_READY", "La cuenta de cobro del artista no está activa.");

  const t = await stripe.transfers.create({
    amount: tx.seller_payout,
    currency: "eur",
    destination: seller.stripe_account_id,
    transfer_group: tx.transfer_group ?? undefined,
    source_transaction: tx.stripe_charge_id,
    metadata: { transaction_id: tx.id, milestone_id: tx.milestone_id },
  }, { idempotencyKey: `tr_${tx.id}` });

  await db.from("transactions").update({ status: "transferred", stripe_transfer_id: t.id }).eq("id", tx.id).eq("status", "succeeded");
  await db.from("milestones").update({ status: "liberado" }).eq("id", tx.milestone_id);
  await db.from("audit_log").insert({
    actor: user.id, action: "milestone_released", target_table: "transactions", target_id: tx.id,
    details: { transfer_id: t.id, amount: tx.seller_payout },
  });
  return json({ ok: true, transferId: t.id });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method === "GET") return json({ publishableKey: PK, test: SK.startsWith("sk_test_"), ready: Boolean(SK && PK) });
  if (req.method !== "POST") return fail(405, "METHOD", "Método no permitido.");
  if (!SK) return fail(503, "NOT_CONFIGURED", "Los pagos todavía no están configurados.");
  try {
    const user = await userFrom(req);
    if (!user) return fail(401, "UNAUTHENTICATED", "Inicia sesión.");
    const b = await req.json().catch(() => ({}));
    const id = typeof b.milestoneId === "string" ? b.milestoneId : "";
    switch (b.action) {
      case "onboard": return await onboard(user);
      case "status": return await status(user);
      case "checkout": return id ? await checkout(user, id) : fail(400, "BAD_REQUEST", "Falta el hito.");
      case "release": return id ? await release(user, id) : fail(400, "BAD_REQUEST", "Falta el hito.");
      default: return fail(400, "BAD_REQUEST", "Acción no válida.");
    }
  } catch (e) {
    console.error(e);
    const msg = e instanceof Stripe.errors.StripeError ? e.message : "Error interno";
    return fail(500, "INTERNAL", msg);
  }
});
