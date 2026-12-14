# KomaDeck · Pagos con Stripe Connect

Cobro por hitos con **Separate Charges and Transfers**. El cliente paga cada hito a KomaDeck, el dinero queda retenido y, cuando el cliente aprueba el hito, se transfiere al artista **exactamente el 93 %**. KomaDeck paga la tarifa de Stripe con su 7 %.

## Qué hay

| Archivo | Qué hace |
| --- | --- |
| `lib/fees.ts` | Reparto 93/7, pedido mínimo de 12,00 €, IVA incluido en el 7 %, cálculo del margen y alertas. Sin dependencias. |
| `lib/fees.test.ts` | 13 pruebas (`npx vitest run`). |
| `lib/gateway-pricing.ts` | Tarifas estimadas de Stripe, solo como respaldo si aún no llega la real. |
| `app/api/connect/onboard` | Da de alta la cuenta de cobro del artista en Stripe. |
| `app/api/checkout` | Crea el pago de un hito. El importe sale de la base de datos. Siempre en EUR y con tarjeta. |
| `app/api/webhooks/stripe` | Guarda la tarifa real, el margen y el IVA; alertas, reembolsos y disputas. |
| `app/api/milestones/[id]/release` | Transfiere el 93 % al artista cuando el cliente aprueba. |
| `supabase/migrations/…_pagos_stripe.sql` | Tablas `transactions`, `margin_alerts` y `webhook_events`. **Ya aplicada en komadeck-pruebas.** |

Se copia dentro del proyecto Next.js (plantilla `with-supabase`). Si ya tienes `lib/supabase/server.ts`, quédate con el tuyo.

## Probarlo en local

1. Crea una cuenta de Stripe y activa Connect: https://dashboard.stripe.com/connect
2. Copia `.env.example` a `.env.local` y rellénalo con las claves **de prueba** (`sk_test_…`).
3. `npm install stripe @supabase/supabase-js @supabase/ssr`
4. Instala la CLI de Stripe (https://docs.stripe.com/stripe-cli) y escucha los webhooks:
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe` (te da el `whsec_…`).
5. Recorrido:
   - El artista llama a `POST /api/connect/onboard` y completa el alta con los datos de prueba de Stripe.
   - El cliente llama a `POST /api/checkout` con `{ "milestoneId": "…" }` y paga con la tarjeta `4242 4242 4242 4242`.
   - En `transactions` aparecen la tarifa real, el margen y el IVA.
   - El cliente llama a `POST /api/milestones/<id>/release`: el artista recibe el 93 %.
6. Para probar la alerta, paga con una tarjeta de prueba de fuera del EEE (por ejemplo `4000 0007 6000 0002`, Brasil) un hito de 12 €.

## Decisiones provisionales (cada una en un solo sitio)

- **Comisión:** 7 % por defecto en `profiles.fee_bps` (700). Ahí irán Fundador o VIP cuando se decida.
- **IVA:** incluido en el 7 %. Vendedor en España: 21 %. Empresa de otro país de la UE con NIF-IVA: inversión del sujeto pasivo. Particular de otro país de la UE: se marca `VAT_REVIEW`. Fuera de la UE: sin IVA. **Revisar con la gestoría.**
- **Alerta:** cuando `retenido − pasarela` es menor que el 1,5 % del total. El vendedor sigue cobrando su 93 %.

## Pendiente

- **PayPal:** necesita decidir qué pasa con los pagos pequeños de fuera del EEE.
- **Reembolsos:** quién asume la tarifa de Stripe, que no se devuelve, y qué pasa si ya se transfirió al artista (`reversals`).
- **Costes de Connect que no van por venta:** 2 €/mes por artista activo y 0,10 € + 0,25 % por transferencia al banco. Se apuntan aparte.
- **Plazos de retención:** confirmar en la documentación de Stripe el máximo de días entre el cobro y la transferencia, y cómo cobran los artistas de fuera de Europa.
- **Facturas:** numeración, PDF y envío con Resend.
