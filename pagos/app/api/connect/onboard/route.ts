/**
 * POST /api/connect/onboard
 *
 * Crea (una vez) la cuenta conectada del artista y devuelve el enlace al alta de Stripe,
 * donde el artista mete sus datos y su IBAN. KomaDeck nunca ve ni guarda esos datos.
 * Cuando Stripe termina, el webhook account.updated activa payouts_enabled.
 */
import { NextResponse } from 'next/server';
import { fail } from '@/lib/http';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Inicia sesión.');

  const db = supabaseAdmin();
  const { data: profile } = await db
    .from('profiles')
    .select('id, role, stripe_account_id, tax_country')
    .eq('id', user.id)
    .single();
  if (!profile || profile.role !== 'artist') return fail(403, 'FORBIDDEN', 'Solo para artistas.');

  let accountId = profile.stripe_account_id as string | null;
  if (!accountId) {
    const account = await stripe().accounts.create(
      {
        type: 'express',
        country: profile.tax_country ?? 'ES',
        email: user.email ?? undefined,
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        business_profile: { product_description: 'Ilustración y artesanía por encargo en KomaDeck' },
        metadata: { profile_id: profile.id },
      },
      { idempotencyKey: `acct_${profile.id}` },
    );
    accountId = account.id;
    await db.from('profiles').update({ stripe_account_id: accountId }).eq('id', profile.id);
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) throw new Error('Falta NEXT_PUBLIC_SITE_URL');
  const link = await stripe().accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    refresh_url: `${site}/artista/cobros?reintentar=1`,
    return_url: `${site}/artista/cobros?listo=1`,
  });

  return NextResponse.json({ url: link.url });
}
