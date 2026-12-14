-- Mensajes del formulario de contacto
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) <= 120 and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  profile text not null check (char_length(profile) <= 60),
  message text not null check (char_length(message) between 10 and 2000),
  page text check (char_length(page) <= 200),
  privacy_accepted boolean not null check (privacy_accepted),
  status text not null default 'abierto' check (status in ('abierto','en curso','resuelto','spam')),
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages(created_at desc);

-- Suscriptores de la newsletter (doble confirmación por email)
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) <= 120 and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  status text not null default 'pendiente' check (status in ('pendiente','confirmado','baja')),
  token uuid not null default gen_random_uuid(),
  consent_text text not null check (char_length(consent_text) <= 300),
  source text check (char_length(source) <= 60),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz
);

alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Cualquiera puede enviar; solo el equipo lee y gestiona
create policy "cualquiera envía un mensaje" on public.contact_messages for insert to anon, authenticated
  with check (status = 'abierto' and notified_at is null);
create policy "equipo lee mensajes" on public.contact_messages for select using ((select private.is_team()));
create policy "equipo gestiona mensajes" on public.contact_messages for update
  using ((select private.is_team())) with check ((select private.is_team()));

create policy "cualquiera se suscribe" on public.newsletter_subscribers for insert to anon, authenticated
  with check (status = 'pendiente' and confirmed_at is null and unsubscribed_at is null);
create policy "equipo lee suscriptores" on public.newsletter_subscribers for select using ((select private.is_team()));
create policy "equipo gestiona suscriptores" on public.newsletter_subscribers for update
  using ((select private.is_team())) with check ((select private.is_team()));
create policy "equipo borra suscriptores" on public.newsletter_subscribers for delete using ((select private.is_team()));

-- Freno anti-spam: como mucho 3 mensajes por email y hora, y 60 en total por hora
create function private.limit_contact() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.contact_messages
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Demasiados mensajes. Prueba más tarde.' using errcode = 'P0001';
  end if;
  new.email := lower(trim(new.email));
  return new;
end $$;
create trigger contact_limit before insert on public.contact_messages
  for each row execute function private.limit_contact();

create function private.normalize_subscriber() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.email := lower(trim(new.email));
  return new;
end $$;
create trigger newsletter_normalize before insert on public.newsletter_subscribers
  for each row execute function private.normalize_subscriber();
