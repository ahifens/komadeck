/**
 * POST /api/milestones/:id/release
 *
 * El cliente aprueba el hito (o el equipo lo libera tras mediar). Se transfiere al
 * artista exactamente seller_payout (el 93 %). El 7 % se queda en el saldo de KomaDeck,
 * que ya pagó a Stripe su tarifa.
 */
import { NextResponse } from 'next/server';
import { fail } from '@/lib/http';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: milestoneId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Inicia sesión.');

  const db = supabaseAdmin();

  const { data: tx } = await db
    .from('transactions')
    .select('id, status, buyer, seller, seller_payout, stripe_charge_id, stripe_transfer_id, transfer_group, milestone_id')
    .eq('milestone_id', milestoneId)
    .eq('gateway', 'stripe')
    .not('status', 'in', '(failed,canceled)')
    .maybeSingle();
  if (!tx) return fail(404, 'NOT_FOUND', 'Este hito no tiene un pago.');

  // Solo el cliente que pagó o el equipo
  const { data: me } = await db.from('profiles').select('role').eq('id', user.id).single();
  if (tx.buyer !== user.id && me?.role !== 'team') return fail(403, 'FORBIDDEN', 'No puedes liberar este pago.');

  if (tx.status === 'transferred') return NextResponse.json({ ok: true, transferId: tx.stripe_transfer_id });
  if (tx.status !== 'succeeded' || !tx.stripe_charge_id) {
    return fail(409, 'NOT_RELEASABLE', 'El pago no está disponible para liberar.');
  }

  const { data: seller } = await db
    .from('profiles')
    .select('stripe_account_id, payouts_enabled')
    .eq('id', tx.seller)
    .single();
  if (!seller?.stripe_account_id || !seller.payouts_enabled) {
    return fail(409, 'SELLER_NOT_READY', 'La cuenta de cobro del artista no está activa.');
  }

  // source_transaction: permite transferir aunque el cargo aún no esté disponible en el saldo.
  // La clave de idempotencia impide transferir dos veces si se pulsa dos veces.
  const transfer = await stripe().transfers.create(
    {
      amount: tx.seller_payout,
      currency: 'eur',
      destination: seller.stripe_account_id,
      transfer_group: tx.transfer_group ?? undefined,
      source_transaction: tx.stripe_charge_id,
      metadata: { transaction_id: tx.id, milestone_id: tx.milestone_id },
    },
    { idempotencyKey: `tr_${tx.id}` },
  );

  await db
    .from('transactions')
    .update({ status: 'transferred', stripe_transfer_id: transfer.id })
    .eq('id', tx.id)
    .eq('status', 'succeeded');
  await db.from('milestones').update({ status: 'liberado' }).eq('id', tx.milestone_id);
  await db.from('audit_log').insert({
    actor: user.id,
    action: 'milestone_released',
    target_table: 'transactions',
    target_id: tx.id,
    details: { transfer_id: transfer.id, amount: tx.seller_payout },
  });

  return NextResponse.json({ ok: true, transferId: transfer.id });
}
