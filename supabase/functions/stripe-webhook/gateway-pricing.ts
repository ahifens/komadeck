/**
 * Tarifas ESTIMADAS de Stripe para cuentas en España (tarifa estándar publicada).
 * Solo se usan si Stripe aún no ha devuelto la tarifa real del cargo.
 * Revisar con https://stripe.com/es/pricing antes de lanzar: pueden cambiar.
 *
 * Cobramos siempre en EUR, así que no aplica el +2 % por conversión de moneda.
 */
export type CardRegion = 'EEA' | 'UK' | 'INTL';

const STRIPE_CARD: Record<CardRegion, { bps: number; fixed: number }> = {
  EEA: { bps: 150, fixed: 25 }, // 1,5 % + 0,25 € (tarjeta estándar del EEE)
  UK: { bps: 250, fixed: 25 }, // 2,5 % + 0,25 €
  INTL: { bps: 315, fixed: 25 }, // 3,15 % + 0,25 €
};

const EEA = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE',
  'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'IS', 'LI', 'NO',
]);

export function cardRegion(country: string | null | undefined): CardRegion {
  if (!country) return 'INTL';
  const c = country.toUpperCase();
  if (EEA.has(c)) return 'EEA';
  if (c === 'GB') return 'UK';
  return 'INTL';
}

export function estimateStripeFee(total: number, region: CardRegion): number {
  const t = STRIPE_CARD[region];
  return Math.round((total * t.bps) / 10000) + t.fixed;
}
