import Stripe from 'stripe';

let client: Stripe | null = null;

/** Cliente de Stripe, solo en el servidor. */
export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('Falta STRIPE_SECRET_KEY');
    client = new Stripe(key, { appInfo: { name: 'KomaDeck' } });
  }
  return client;
}
