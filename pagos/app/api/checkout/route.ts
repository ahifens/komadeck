/**
 * POST /api/checkout  { milestoneId }
 *
 * El cliente paga un hito. El dinero entra en el saldo de KomaDeck (Separate Charges
 * and Transfers) y se queda ahí hasta que el cliente aprueba el hito: entonces
 * /api/milestones/[id]/release transfiere el 93 % al artista.
 *
 * El importe SIEMPRE sale de la base de datos, nunca del navegador.
 */
import { NextResponse } from 'next/server';
import { FeeError, splitSale } from '@/lib/fees';
import { fail } from '@/lib/http';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const milestoneId = body?.milestoneId;
  if (typeof milestoneId !== 'string') return fail(400, 'BAD_REQUEST', 'Falta el hito.');

  // 1. Quién paga
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Inicia sesión para pagar.');

  const db = supabaseAdmin();

  // 2. Hito, encargo y artista
  const { data: milestone } = await db
    .from('milestones')
    .select('id, commission_id, title, amount_cents, status')
    .eq('id', milestoneId)
    .maybeSingle();
  if (!milestone) return fail(404, 'NOT_FOUND', 'Hito no encontrado.');

  const { data: commission } = await db
    .from('commissions')
    .select('id, client, artist, status, title')
    .eq('id', milestone.commission_id)
    .single();
  if (!commission || commission.client !== user.id) return fail(403, 'FORBIDDEN', 'Este encargo no es tuyo.');
  if (commission.status !== 'en_curso') return fail(409, 'COMMISSION_NOT_ACTIVE', 'El encargo no está en curso.');
  if (milestone.status !== 'pendiente') return fail(409, 'ALREADY_PAID', 'Este hito ya está pagado.');

  const { data: seller } = await db
    .from('profiles')
    .select('id, stripe_account_id, payouts_enabled, fee_bps, suspended')
    .eq('id', commission.artist)
    .single();
  if (!seller?.stripe_account_id || !seller.payouts_enabled || seller.suspended) {
    return fail(409, 'SELLER_NOT_READY', 'El artista todavía no puede recibir pagos.');
  }

  // 3. Reparto 93/7 (bloquea pedidos < 12,00 €)
  let split;
  try {
    split = splitSale(milestone.amount_cents, seller.fee_bps);
  } catch (e) {
    if (e instanceof FeeError) return fail(422, e.code, e.message);
    throw e;
  }

  // 4. Si ya hay un pago a medias para este hito, lo reutilizamos
  const { data: live } = await db
    .from('transactions')
    .select('id, status, total_amount, stripe_payment_intent_id')
    .eq('milestone_id', milestone.id)
    .not('status', 'in', '(failed,canceled)')
    .maybeSingle();

  if (live) {
    if (live.status !== 'pending' || !live.stripe_payment_intent_id) {
      return fail(409, 'ALREADY_PAID', 'Este hito ya tiene un pago.');
    }
    const pi = await stripe().paymentIntents.retrieve(live.stripe_payment_intent_id);
    if (live.total_amount === split.total_amount && pi.status !== 'canceled' && pi.status !== 'succeeded') {
      return NextResponse.json({ transactionId: live.id, clientSecret: pi.client_secret });
    }
    // El importe cambió o el intento caducó: se cancela y se crea uno nuevo
    if (pi.status !== 'canceled' && pi.status !== 'succeeded') await stripe().paymentIntents.cancel(pi.id);
    await db.from('transactions').update({ status: 'canceled' }).eq('id', live.id);
  }

  // 5. Registramos la transacción antes de llamar a Stripe
  const transferGroup = `milestone_${milestone.id}`;
  const { data: tx, error: txErr } = await db
    .from('transactions')
    .insert({
      milestone_id: milestone.id,
      commission_id: commission.id,
      seller: seller.id,
      buyer: user.id,
      gateway: 'stripe',
      currency: 'eur',
      status: 'pending',
      ...split,
      transfer_group: transferGroup,
    })
    .select('id')
    .single();
  if (txErr || !tx) {
    // 23505: otra pestaña creó el pago a la vez
    if (txErr?.code === '23505') return fail(409, 'IN_PROGRESS', 'Ya hay un pago en curso para este hito.');
    throw txErr;
  }

  // 6. Cobro en la cuenta de KomaDeck, siempre en EUR y solo con tarjeta
  try {
    const pi = await stripe().paymentIntents.create(
      {
        amount: split.total_amount,
        currency: 'eur',
        allowed_payment_method_types: ['card'],
        transfer_group: transferGroup,
        description: `KomaDeck · ${commission.title} · ${milestone.title}`,
        metadata: { transaction_id: tx.id, milestone_id: milestone.id, commission_id: commission.id },
      },
      { idempotencyKey: `pi_${tx.id}` },
    );
    await db.from('transactions').update({ stripe_payment_intent_id: pi.id }).eq('id', tx.id);
    return NextResponse.json({ transactionId: tx.id, clientSecret: pi.client_secret });
  } catch (e) {
    await db.from('transactions').update({ status: 'failed' }).eq('id', tx.id);
    throw e;
  }
}
