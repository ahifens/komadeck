-- Pagos de KomaDeck: transacciones con desglose 93/7, alertas de margen y webhooks.
-- Solo el servidor (clave secreta) escribe en estas tablas.

-- 1. Datos de cobro y fiscales del vendedor
alter table public.profiles
  add column stripe_account_id text unique,
  add column payouts_enabled boolean not null default false,
  add column tax_country text check (tax_country ~ '^[A-Z]{2}$'),
  add column vat_number text,
  add column fee_bps int not null default 700 check (fee_bps between 0 and 10000);

-- El usuario no puede tocar su cuenta de cobro ni su comisión
create or replace function public.guard_profile_fields() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' and not public.is_team() then
    if new.role is distinct from old.role
       or new.verified is distinct from old.verified
       or new.founder is distinct from old.founder
       or new.suspended is distinct from old.suspended
       or new.stripe_account_id is distinct from old.stripe_account_id
       or new.payouts_enabled is distinct from old.payouts_enabled
       or new.fee_bps is distinct from old.fee_bps then
      raise exception 'No puedes cambiar estos campos de tu perfil';
    end if;
  end if;
  return new;
end $$;

-- 2. Transacciones
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones on delete restrict,
  commission_id uuid not null references public.commissions on delete restrict,
  seller uuid not null references public.profiles on delete restrict,
  buyer uuid not null references public.profiles on delete restrict,
  gateway text not null check (gateway in ('stripe','paypal')),
  currency text not null default 'eur' check (currency = 'eur'),
  status text not null default 'pending' check (status in
    ('pending','succeeded','failed','canceled','transferred','refunded','partially_refunded','disputed')),

  total_amount int not null check (total_amount >= 1200),
  fee_bps int not null check (fee_bps between 0 and 10000),
  seller_payout int not null check (seller_payout >= 0),
  total_fee_retained int not null check (total_fee_retained >= 0),

  gateway_fee int,
  gateway_fee_source text check (gateway_fee_source in ('estimated','actual')),
  platform_net_revenue int,
  vat_regime text,
  vat_rate_bps int,
  fee_vat_base int,
  fee_vat_amount int,
  platform_net_after_vat int,
  vat_needs_review boolean not null default false,
  card_country text,

  transfer_group text,
  stripe_payment_intent_id text unique,
  stripe_charge_id text unique,
  stripe_transfer_id text unique,
  paypal_order_id text unique,
  paypal_capture_id text unique,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (seller_payout + total_fee_retained = total_amount),
  check (fee_vat_base is null or fee_vat_base + fee_vat_amount = total_fee_retained)
);

-- Un solo pago vivo por hito
create unique index transactions_one_live_per_milestone
  on public.transactions(milestone_id) where status not in ('failed','canceled');
create index transactions_commission_idx on public.transactions(commission_id);
create index transactions_seller_idx on public.transactions(seller);
create index transactions_buyer_idx on public.transactions(buyer);

create trigger transactions_touch before update on public.transactions
  for each row execute function public.touch_updated_at();

-- 3. Alertas (margen bajo, margen negativo, disputas, IVA por revisar)
create table public.margin_alerts (
  id bigint generated always as identity primary key,
  transaction_id uuid not null references public.transactions on delete cascade,
  level text not null check (level in ('LOW_MARGIN','NEGATIVE_MARGIN','DISPUTE','VAT_REVIEW')),
  margin_bps int,
  details jsonb,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index margin_alerts_tx_idx on public.margin_alerts(transaction_id);

-- 4. Eventos de webhook ya procesados (para no procesar dos veces)
create table public.webhook_events (
  id text primary key,
  gateway text not null,
  type text not null,
  processed_at timestamptz not null default now()
);

-- 5. Seguridad: lectura para participantes y equipo; escritura solo desde el servidor
alter table public.transactions enable row level security;
alter table public.margin_alerts enable row level security;
alter table public.webhook_events enable row level security;

create policy "participantes y equipo ven sus pagos" on public.transactions for select
  using (seller = (select auth.uid()) or buyer = (select auth.uid()) or (select public.is_team()));
create policy "equipo ve alertas" on public.margin_alerts for select
  using ((select public.is_team()));
create policy "equipo marca alertas resueltas" on public.margin_alerts for update
  using ((select public.is_team())) with check ((select public.is_team()));
create policy "equipo ve webhooks" on public.webhook_events for select
  using ((select public.is_team()));
