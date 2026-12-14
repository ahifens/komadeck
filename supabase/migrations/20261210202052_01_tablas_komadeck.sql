create type public.user_role as enum ('artist','client','team');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_-]{3,30}$'),
  display_name text not null,
  role public.user_role not null default 'client',
  bio text,
  avatar_path text,
  verified boolean not null default false,
  founder boolean not null default false,
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references public.profiles on delete cascade,
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null,
  tagline text,
  theme text not null default 'noche',
  layout text not null default 'portada',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.works (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles on delete cascade,
  title text not null,
  description text,
  original_path text,
  public_path text,
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index works_owner_idx on public.works(owner);

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  client uuid not null references public.profiles on delete restrict,
  artist uuid not null references public.profiles on delete restrict,
  title text not null,
  brief text,
  status text not null default 'solicitud'
    check (status in ('solicitud','en_curso','entregado','cerrado','disputa','cancelado')),
  total_cents int check (total_cents >= 0),
  currency text not null default 'EUR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client <> artist)
);
create index commissions_client_idx on public.commissions(client);
create index commissions_artist_idx on public.commissions(artist);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references public.commissions on delete cascade,
  position int not null default 1,
  title text not null,
  amount_cents int not null check (amount_cents >= 0),
  status text not null default 'pendiente'
    check (status in ('pendiente','depositado','liberado','reembolsado')),
  updated_at timestamptz not null default now()
);
create index milestones_commission_idx on public.milestones(commission_id);

create table public.points_ledger (
  id bigint generated always as identity primary key,
  artist uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('month_paid','redeem','free_month','adjust')),
  points int not null,
  note text,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index points_ledger_artist_idx on public.points_ledger(artist);
create index points_ledger_created_by_idx on public.points_ledger(created_by);

create table public.settings (
  key text primary key,
  value jsonb,
  note text,
  updated_at timestamptz not null default now()
);

create table public.email_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'general',
  subject text not null,
  body text not null,
  auto_event text,
  updated_at timestamptz not null default now()
);

create table public.email_log (
  id bigint generated always as identity primary key,
  to_profile uuid references public.profiles on delete set null,
  to_email text not null,
  template_id uuid references public.email_templates on delete set null,
  subject text not null,
  kind text not null default 'manual' check (kind in ('manual','auto')),
  status text not null default 'pendiente' check (status in ('pendiente','enviado','error')),
  provider_id text,
  sent_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index email_log_to_profile_idx on public.email_log(to_profile);
create index email_log_template_idx on public.email_log(template_id);
create index email_log_sent_by_idx on public.email_log(sent_by);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references public.profiles on delete set null,
  action text not null,
  target_table text,
  target_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_actor_idx on public.audit_log(actor);

-- updated_at automático
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create trigger sites_touch before update on public.sites for each row execute function public.touch_updated_at();
create trigger commissions_touch before update on public.commissions for each row execute function public.touch_updated_at();
create trigger milestones_touch before update on public.milestones for each row execute function public.touch_updated_at();
create trigger email_templates_touch before update on public.email_templates for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings for each row execute function public.touch_updated_at();

-- valores del programa de puntos: todavía en estudio
insert into public.settings (key, value, note) values
  ('points_per_paid_month', null, 'Puntos por cada mes de suscripción pagado. En estudio.'),
  ('points_per_free_month', null, 'Puntos necesarios para canjear un mes gratis. En estudio.');
