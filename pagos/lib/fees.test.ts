import { describe, expect, it } from 'vitest';
import { FeeError, MIN_ORDER_CENTS, settle, splitSale, vatIncluded, vatRuleFor } from './fees';
import { cardRegion, estimateStripeFee } from './gateway-pricing';

describe('splitSale', () => {
  it('reparte 93/7 exacto', () => {
    expect(splitSale(10000)).toEqual({ total_amount: 10000, fee_bps: 700, seller_payout: 9300, total_fee_retained: 700 });
  });

  it('la suma siempre cuadra al céntimo', () => {
    for (let t = MIN_ORDER_CENTS; t <= 50000; t += 7) {
      const s = splitSale(t);
      expect(s.seller_payout + s.total_fee_retained).toBe(t);
      expect(Math.abs(s.seller_payout - t * 0.93)).toBeLessThanOrEqual(0.5);
    }
  });

  it('redondea medio céntimo hacia arriba a favor del vendedor', () => {
    // 1250 * 0,93 = 1162,5
    expect(splitSale(1250).seller_payout).toBe(1163);
  });

  it('bloquea pedidos por debajo de 12,00 €', () => {
    expect(() => splitSale(1199)).toThrowError(FeeError);
    expect(splitSale(1200).seller_payout).toBe(1116);
  });

  it('rechaza importes no enteros y comisiones fuera de rango', () => {
    expect(() => splitSale(1500.5)).toThrowError(/entero/);
    expect(() => splitSale(1500, -1)).toThrowError(/rango/);
  });

  it('admite otro porcentaje por plan', () => {
    expect(splitSale(10000, 500).seller_payout).toBe(9500);
    expect(splitSale(10000, 0).total_fee_retained).toBe(0);
  });
});

describe('IVA', () => {
  it('separa el 21 % incluido', () => {
    expect(vatIncluded(84, 2100)).toEqual({ base: 69, vat: 15 });
    expect(vatIncluded(700, 2100)).toEqual({ base: 579, vat: 121 });
  });

  it('elige el régimen según el vendedor', () => {
    expect(vatRuleFor('ES', null).regime).toBe('ES_21');
    expect(vatRuleFor('FR', 'FR12345678901').regime).toBe('EU_REVERSE_CHARGE');
    expect(vatRuleFor('FR', null)).toMatchObject({ regime: 'EU_B2C_REVIEW', needs_review: true });
    expect(vatRuleFor('US', null)).toMatchObject({ regime: 'OUTSIDE_EU', rate_bps: 0 });
  });
});

describe('settle', () => {
  const es = vatRuleFor('ES', null);

  it('12 € con tarjeta del EEE: margen sano', () => {
    const s = splitSale(1200);
    const fee = estimateStripeFee(1200, 'EEA'); // 18 + 25
    expect(fee).toBe(43);
    const r = settle(s, fee, es);
    expect(r.platform_net_revenue).toBe(41);
    expect(r.alert).toBeNull();
    expect(r.fee_vat_base + r.fee_vat_amount).toBe(84);
    expect(r.platform_net_after_vat).toBe(69 - 43);
  });

  it('alerta de margen bajo (< 1,5 % del total) sin tocar el pago al vendedor', () => {
    const s = splitSale(1200);
    const r = settle(s, 70, es); // margen 14 céntimos = 1,16 %
    expect(r.alert).toBe('LOW_MARGIN');
    expect(s.seller_payout).toBe(1116);
  });

  it('el límite exacto del 1,5 % no salta', () => {
    const s = splitSale(10000); // retenido 700, 1,5 % = 150
    expect(settle(s, 550, es).alert).toBeNull();
    expect(settle(s, 551, es).alert).toBe('LOW_MARGIN');
  });

  it('marca margen negativo', () => {
    expect(settle(splitSale(1200), 90, es).alert).toBe('NEGATIVE_MARGIN');
  });
});

describe('cardRegion', () => {
  it('clasifica por país de la tarjeta', () => {
    expect(cardRegion('ES')).toBe('EEA');
    expect(cardRegion('NO')).toBe('EEA');
    expect(cardRegion('GB')).toBe('UK');
    expect(cardRegion('US')).toBe('INTL');
    expect(cardRegion(null)).toBe('INTL');
  });
});
