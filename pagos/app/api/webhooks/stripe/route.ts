/**
 * POST /api/webhooks/stripe
 *
 * Eventos que escuchamos:
 *  - payment_intent.succeeded  → guarda la tarifa REAL de Stripe, el margen y el IVA; alerta si hace falta.
 *  - payment_intent.payment_failed / canceled → marca el pago.
 *  - charge.refunded           → marca reembolso.
 *  - charge.dispute.created    → marca disputa y crea alerta.
 *  - account.updated           → activa o desactiva los cobros del artista.
 *
 * Cada evento se procesa una sola vez (tabla webhook_events) y los cambios son
 * idempotentes: repetir un evento deja la base de datos igual.
 */
import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { settle, splitSale, vatRuleFor } from '@/lib/fees';
import { cardRegion, estimateStripeFee } from '@/lib/gateway-pricing';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature');
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new NextResponse('Falta la firma', { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return new NextResponse('Firma no válida', { status: 400 });
  }

  const db = supabaseAdmin();
  const { data: seen } = await db.from('webhook_events').select('id').eq('id', event.id).maybeSingle();
  if (seen) return NextResponse.json({ received: true, duplicate: true });

  switch (event.type) {
    case 'payment_intent.succeeded':
      await onPaymentSucceeded(event.data.object);
      break;
    case 'payment_intent.payment_failed':
    case 'payment_intent.canceled': {
      const pi = event.data.object;
      const status = event.type === 'payment_intent.canceled' ? 'canceled' : 'failed';
      // Un fallo de tarjeta permite reintentar con el mismo intento: solo cancelamos si Stripe lo canceló
      if (status === 'canceled') {
        await db.from('transactions').update({ status }).eq('stripe_payment_intent_id', pi.id).eq('status', 'pending');
      }
      break;
    }
    case 'charge.refunded':
      await onRefund(event.data.object);
      break;
    case 'charge.dispute.created':
      await onDispute(event.data.object);
      break;
    case 'account.updated':
      await onAccountUpdated(event.data.object);
      break;
    default:
      break;
  }

  // Solo se anota cuando se ha procesado bien; si algo falla, Stripe reintenta.
  await db.from('webhook_events').upsert({ id: event.id, gateway: 'stripe', type: event.type });
  return NextResponse.json({ received: true });
}

async function onPaymentSucceeded(piEvent: Stripe.PaymentIntent) {
  const db = supabaseAdmin();
  const txId = piEvent.metadata?.transaction_id;
  if (!txId) return; // no es un pago de hitos

  const { data: tx } = await db
    .from('transactions')
    .select('id, status, seller, milestone_id, total_amount, fee_bps')
    .eq('id', txId)
    .single();
  if (!tx || tx.status !== 'pending') return;

  // Tarifa real: está en la balance transaction del cargo
  const pi = await stripe().paymentIntents.retrieve(piEvent.id, {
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
  const db = supabaseAdmin();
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
  const db = supabaseAdmin();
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
  const db = supabaseAdmin();
  const ready = Boolean(account.payouts_enabled && account.capabilities?.transfers === 'active');
  await db.from('profiles').update({ payouts_enabled: ready }).eq('stripe_account_id', account.id);
}
