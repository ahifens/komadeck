// Webhook de Stripe para KomaDeck (Supabase Edge Function «stripe-webhook», sin JWT: verifica la firma de Stripe).
//
//  - payment_intent.succeeded  → guarda la tarifa REAL de Stripe, el margen y el IVA; alerta si hace falta.
//  - payment_intent.canceled   → marca el pago como cancelado.
//  - charge.refunded           → marca reembolso.
//  - charge.dispute.created    → marca disputa y crea alerta.
//  - account.updated           → activa o desactiva los cobros del artista.
//
// Cada evento se procesa una sola vez (tabla webhook_events) y los cambios son idempotentes.
// Secretos: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.

import Stripe from "npm:stripe@23.3.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { settle, splitSale, vatRuleFor } from "./fees.ts";
import { cardRegion, estimateStripeFee } from "./gateway-pricing.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "sk_test_missing", {
  httpClient: Stripe.createFetchHttpClient(),
  appInfo: { name: "KomaDeck" },
});
const crypto = Stripe.createSubtleCryptoProvider();
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Método no permitido", { status: 405 });
  const signature = req.headers.get("stripe-signature");
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!signature || !secret) return new Response("Falta la firma", { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await req.text(), signature, secret, undefined, crypto);
  } catch {
    return new Response("Firma no válida", { status: 400 });
  }

  const { data: seen } = await db.from("webhook_events").select("id").eq("id", event.id).maybeSingle();
  if (seen) return Response.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await onPaymentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      case "payment_intent.canceled": {
        const pi = event.data.object as Stripe.PaymentIntent;
        await db.from("transactions").update({ status: "canceled" }).eq("stripe_payment_intent_id", pi.id).eq("status", "pending");
        break;
      }
      case "charge.refunded":
        await onRefund(event.data.object as Stripe.Charge);
        break;
      case "charge.dispute.created":
        await onDispute(event.data.object as Stripe.Dispute);
        break;
      case "account.updated":
        await onAccountUpdated(event.data.object as Stripe.Account);
        break;
      default:
        break;
    }
  } catch (e) {
    console.error(e);
    return new Response("Error procesando el evento", { status: 500 }); // Stripe reintentará
  }

  await db.from("webhook_events").upsert({ id: event.id, gateway: "stripe", type: event.type });
  return Response.json({ received: true });
});

async function onPaymentSucceeded(piEvent: Stripe.PaymentIntent) {
    const txId = piEvent.metadata?.transaction_id;
  if (!txId) return; // no es un pago de hitos

  const { data: tx } = await db
    .from('transactions')
    .select('id, status, seller, milestone_id, total_amount, fee_bps')
    .eq('id', txId)
    .single();
  if (!tx || tx.status !== 'pending') return;

  // Tarifa real: está en la balance transaction del cargo
  const pi = await stripe.paymentIntents.retrieve(piEvent.id, {
    expand: ['latest_charge.balance_transaction'],
  });
  const charge = pi.latest_charge as Stripe.Charge | null;
  const bt = charge?.balance_transaction as Stripe.BalanceTransaction | null | undefined;
  const cardCountry = charge?.payment_method_details?.card?.country ?? null;

  let gatewayFee: number;
  let source: 'actual' | 'estimated';
  if (bt && typeof bt === 'object') {
    gatewayFee = bt.fee; // en céntimos de EUR, la moneda del saldo
    source = 'actual';
  } else {
    gatewayFee = estimateStripeFee(tx.total_amount, cardRegion(cardCountry));
    source = 'estimated';
  }

  const { data: seller } = await db.from('profiles').select('tax_country, vat_number').eq('id', tx.seller).single();
  const vat = vatRuleFor(seller?.tax_country ?? null, seller?.vat_number ?? null);
  const split = splitSale(tx.total_amount, tx.fee_bps);
  const r = settle(split, gatewayFee, vat);

  await db
    .from('transactions')
    .update({
      status: 'succeeded',
      stripe_charge_id: charge?.id ?? null,
      card_country: cardCountry,
      gateway_fee: r.gateway_fee,
      gateway_fee_source: source,
      platform_net_revenue: r.platform_net_revenue,
      vat_regime: r.vat_regime,
      vat_rate_bps: r.vat_rate_bps,
      fee_vat_base: r.fee_vat_base,
      fee_vat_amount: r.fee_vat_amount,
      platform_net_after_vat: r.platform_net_after_vat,
      vat_needs_review: vat.needs_review,
    })
    .eq('id', tx.id)
    .eq('status', 'pending');

  await db.from('milestones').update({ status: 'depositado' }).eq('id', tx.milestone_id);

  // Alertas: el vendedor sigue cobrando su 93 %; solo avisamos al equipo
  const alerts = [];
  if (r.alert) {
    alerts.push({
      transaction_id: tx.id,
      level: r.alert,
      margin_bps: r.margin_bps,
      details: { gateway_fee: r.gateway_fee, source, card_country: cardCountry },
    });
  }
  if (vat.needs_review) {
    alerts.push({ transaction_id: tx.id, level: 'VAT_REVIEW', details: { vat_regime: vat.regime } });
  }
  if (alerts.length) await db.from('margin_alerts').insert(alerts);
}

async function onRefund(charge: Stripe.Charge) {
    const full = charge.amount_refunded >= charge.amount;
  const { data: tx } = await db
    .from('transactions')
    .select('id, milestone_id')
    .eq('stripe_charge_id', charge.id)
    .maybeSingle();
  if (!tx) return;
  await db.from('transactions').update({ status: full ? 'refunded' : 'partially_refunded' }).eq('id', tx.id);
  if (full) await db.from('milestones').update({ status: 'reembolsado' }).eq('id', tx.milestone_id);
}

async function onDispute(dispute: Stripe.Dispute) {
    const chargeId = typeof dispute.charge === 'string' ? dispute.charge : dispute.charge.id;
  const { data: tx } = await db.from('transactions').select('id').eq('stripe_charge_id', chargeId).maybeSingle();
  if (!tx) return;
  await db.from('transactions').update({ status: 'disputed' }).eq('id', tx.id);
  await db.from('margin_alerts').insert({
    transaction_id: tx.id,
    level: 'DISPUTE',
    details: { dispute_id: dispute.id, reason: dispute.reason, amount: dispute.amount },
  });
}

async function onAccountUpdated(account: Stripe.Account) {
    const ready = Boolean(account.payouts_enabled && account.capabilities?.transfers === 'active');
  await db.from('profiles').update({ payouts_enabled: ready }).eq('stripe_account_id', account.id);
}
