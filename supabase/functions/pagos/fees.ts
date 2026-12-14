/**
 * Reglas de comisión de KomaDeck. Todos los importes en céntimos de euro (enteros).
 *
 * - El vendedor recibe exactamente (100 % - fee) del total. Por defecto fee = 7 %.
 * - La plataforma retiene el resto y paga de ahí la pasarela.
 * - Pedido mínimo: 12,00 €.
 * - Alerta si el margen (retenido - pasarela) baja del 1,5 % del total.
 * - El IVA de nuestro servicio va INCLUIDO dentro de lo retenido (decisión provisional).
 */

export const MIN_ORDER_CENTS = 1200;
export const DEFAULT_FEE_BPS = 700; // 7,00 %
export const MARGIN_ALERT_BPS = 150; // 1,50 % del total de la venta
export const ES_VAT_BPS = 2100; // 21 %

export type FeeErrorCode = 'INVALID_AMOUNT' | 'BELOW_MINIMUM' | 'INVALID_FEE';

export class FeeError extends Error {
  constructor(public code: FeeErrorCode, message: string) {
    super(message);
    this.name = 'FeeError';
  }
}

export interface Split {
  total_amount: number;
  fee_bps: number;
  seller_payout: number;
  total_fee_retained: number;
}

/** Reparto de una venta. El retenido se calcula por diferencia: nunca se pierde un céntimo. */
export function splitSale(total: number, feeBps: number = DEFAULT_FEE_BPS): Split {
  if (!Number.isSafeInteger(total) || total <= 0) {
    throw new FeeError('INVALID_AMOUNT', 'El importe debe ser un número entero de céntimos.');
  }
  if (total < MIN_ORDER_CENTS) {
    throw new FeeError('BELOW_MINIMUM', 'El pedido mínimo es de 12,00 €.');
  }
  if (!Number.isInteger(feeBps) || feeBps < 0 || feeBps > 10000) {
    throw new FeeError('INVALID_FEE', 'Comisión fuera de rango.');
  }
  // total * (10000 - feeBps) es entero exacto; el redondeo es al céntimo más próximo.
  const seller_payout = Math.round((total * (10000 - feeBps)) / 10000);
  return {
    total_amount: total,
    fee_bps: feeBps,
    seller_payout,
    total_fee_retained: total - seller_payout,
  };
}

/* ---------- IVA de nuestro servicio de intermediación ---------- */

const EU = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK',
]);

export type VatRegime =
  | 'ES_21' // vendedor en España: 21 % incluido
  | 'EU_REVERSE_CHARGE' // empresa de otro país UE con NIF-IVA: inversión del sujeto pasivo
  | 'EU_B2C_REVIEW' // particular de otro país UE: tipo de su país (OSS). Se calcula al 21 % y se marca para revisar
  | 'OUTSIDE_EU'; // fuera de la UE: sin IVA español

export interface VatRule {
  regime: VatRegime;
  rate_bps: number;
  needs_review: boolean;
}

/**
 * Régimen de IVA según el país fiscal del vendedor y si tiene NIF-IVA intracomunitario.
 * OJO: simplificación. Canarias, Ceuta y Melilla, y la validación VIES del NIF, quedan
 * pendientes. Revisar con la gestoría antes de facturar de verdad.
 */
export function vatRuleFor(taxCountry: string | null, vatNumber: string | null): VatRule {
  const c = (taxCountry ?? 'ES').toUpperCase();
  if (c === 'ES') return { regime: 'ES_21', rate_bps: ES_VAT_BPS, needs_review: false };
  if (EU.has(c)) {
    return vatNumber
      ? { regime: 'EU_REVERSE_CHARGE', rate_bps: 0, needs_review: false }
      : { regime: 'EU_B2C_REVIEW', rate_bps: ES_VAT_BPS, needs_review: true };
  }
  return { regime: 'OUTSIDE_EU', rate_bps: 0, needs_review: false };
}

/** Separa base e IVA de un importe con IVA incluido. */
export function vatIncluded(gross: number, rateBps: number): { base: number; vat: number } {
  const base = Math.round((gross * 10000) / (10000 + rateBps));
  return { base, vat: gross - base };
}

/* ---------- Liquidación: cuando ya sabemos lo que cobra la pasarela ---------- */

export interface Settlement {
  gateway_fee: number;
  platform_net_revenue: number; // retenido - pasarela (definición del negocio)
  vat_regime: VatRegime;
  vat_rate_bps: number;
  fee_vat_base: number; // base imponible de nuestra factura al vendedor
  fee_vat_amount: number; // IVA de esa factura
  platform_net_after_vat: number; // lo que de verdad nos queda: base - pasarela
  margin_bps: number; // platform_net_revenue / total, en puntos básicos (redondeo hacia abajo)
  alert: null | 'LOW_MARGIN' | 'NEGATIVE_MARGIN';
}

export function settle(split: Split, gatewayFee: number, vat: VatRule): Settlement {
  if (!Number.isSafeInteger(gatewayFee) || gatewayFee < 0) {
    throw new FeeError('INVALID_AMOUNT', 'Tarifa de pasarela no válida.');
  }
  const platform_net_revenue = split.total_fee_retained - gatewayFee;
  const { base, vat: vatAmount } = vatIncluded(split.total_fee_retained, vat.rate_bps);
  const margin_bps = Math.floor((platform_net_revenue * 10000) / split.total_amount);
  const alert =
    platform_net_revenue < 0
      ? 'NEGATIVE_MARGIN'
      : platform_net_revenue * 10000 < MARGIN_ALERT_BPS * split.total_amount
        ? 'LOW_MARGIN'
        : null;
  return {
    gateway_fee: gatewayFee,
    platform_net_revenue,
    vat_regime: vat.regime,
    vat_rate_bps: vat.rate_bps,
    fee_vat_base: base,
    fee_vat_amount: vatAmount,
    platform_net_after_vat: base - gatewayFee,
    margin_bps,
    alert,
  };
}
