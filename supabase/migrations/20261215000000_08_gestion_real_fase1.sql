-- Gestión interna real, fase 1: plan de los artistas, consultas de soporte y blog.

/* ---------- Plan del artista ---------- */
alter table public.profiles add column if not exists plan text not null default 'normal';
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('normal','fundador','vip'));
update public.profiles set plan = 'fundador' where founder and plan = 'normal';

-- «founder» se mantiene por compatibilidad y siempre sigue al plan
create or replace function private.sync_founder()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.founder := (new.plan = 'fundador');
  return new;
end $$;
drop trigger if exists sync_founder on public.profiles;
create trigger sync_founder before insert or update of plan, founder on public.profiles
  for each row execute function private.sync_founder();

-- Solo el equipo puede cambiar el plan (además de los campos que ya protegía)
create or replace function public.guard_profile_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' and not private.is_team() then
    if new.role is distinct from old.role
       or new.verified is distinct from old.verified
       or new.founder is distinct from old.founder
       or new.plan is distinct from old.plan
       or new.suspended is distinct from old.suspended
       or new.stripe_account_id is distinct from old.stripe_account_id
       or new.payouts_enabled is distinct from old.payouts_enabled
       or new.fee_bps is distinct from old.fee_bps then
      raise exception 'No puedes cambiar estos campos de tu perfil';
    end if;
  end if;
  return new;
end $$;

-- El equipo necesita ver el email de cada cuenta en Artistas
create or replace function public.team_accounts()
returns table (id uuid, email text, last_sign_in_at timestamptz, email_confirmed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text, u.last_sign_in_at, u.email_confirmed_at
  from auth.users u
  where private.is_team()
$$;
revoke all on function public.team_accounts() from public, anon;
grant execute on function public.team_accounts() to authenticated;

/* ---------- Consultas de soporte ---------- */
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity,
  author uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  category text not null check (category in ('cuenta','cobros','encargo','web','otro')),
  subject text not null check (char_length(subject) between 4 and 120),
  message text not null check (char_length(message) between 10 and 4000),
  status text not null default 'abierto' check (status in ('abierto','en curso','resuelto')),
  reply text check (char_length(reply) <= 4000),
  replied_at timestamptz,
  replied_by uuid references public.profiles(id) on delete set null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists support_tickets_number_key on public.support_tickets(number);
create index if not exists support_tickets_author_idx on public.support_tickets(author);
alter table public.support_tickets enable row level security;

create policy "cada uno crea sus consultas" on public.support_tickets for insert to authenticated
  with check (author = (select auth.uid()) and status = 'abierto' and reply is null and replied_at is null and notified_at is null);
create policy "cada uno ve sus consultas" on public.support_tickets for select to authenticated
  using (author = (select auth.uid()) or (select private.is_team()));
create policy "el equipo gestiona las consultas" on public.support_tickets for update to authenticated
  using ((select private.is_team())) with check ((select private.is_team()));

-- Máximo 5 consultas por persona y hora
create or replace function private.limit_tickets()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.support_tickets where author = new.author and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Demasiadas consultas seguidas. Prueba de nuevo dentro de un rato.';
  end if;
  return new;
end $$;
drop trigger if exists limit_tickets on public.support_tickets;
create trigger limit_tickets before insert on public.support_tickets
  for each row execute function private.limit_tickets();

create or replace function private.touch_updated()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists touch_ticket on public.support_tickets;
create trigger touch_ticket before update on public.support_tickets
  for each row execute function private.touch_updated();

drop trigger if exists correo_soporte on public.support_tickets;
create trigger correo_soporte after insert on public.support_tickets
  for each row execute function private.call_correos('soporte');

/* ---------- Blog ---------- */
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  title text not null check (char_length(title) between 4 and 140),
  category text not null default 'Novedades' check (category in ('Novedades','Guías','Comunidad')),
  excerpt text not null default '' check (char_length(excerpt) <= 300),
  body text not null default '' check (char_length(body) <= 20000),
  published boolean not null default false,
  published_at timestamptz,
  newsletter boolean not null default true,
  newsletter_sent_at timestamptz,
  author uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.blog_posts enable row level security;
create policy "todos leen lo publicado" on public.blog_posts for select to anon, authenticated
  using (published or (select private.is_team()));
create policy "el equipo escribe el blog" on public.blog_posts for all to authenticated
  using ((select private.is_team())) with check ((select private.is_team()));
drop trigger if exists touch_post on public.blog_posts;
create trigger touch_post before update on public.blog_posts
  for each row execute function private.touch_updated();
