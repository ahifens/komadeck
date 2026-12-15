-- 16 · Correos: enviar desde la gestión, plantillas y automáticos editables

alter table public.email_templates
  add column if not exists title text,
  add column if not exists enabled boolean not null default true;
create unique index if not exists email_templates_auto_event_key on public.email_templates (auto_event) where auto_event is not null;

-- Las plantillas de ejemplo guardaban «\n» como texto: se convierten en saltos de línea reales.
update public.email_templates set body = replace(body, '\n', E'\n') where body like '%\n%';

insert into public.email_templates (name, category, auto_event, subject, title, body) values
 ('Respuesta a quien escribe por el formulario', 'contacto', 'contacto_respuesta', 'Hemos recibido tu mensaje', '¡Gracias por escribirnos!',
  E'Hemos recibido tu mensaje y ya lo tiene el equipo de KomaDeck.\n\nTe responderemos en un máximo de 12 horas a este mismo email.'),
 ('Aviso al equipo de un mensaje del formulario', 'contacto', 'contacto_aviso', 'Nuevo mensaje de contacto: {{nombre}}', null, ''),
 ('Confirmación de la suscripción a la newsletter', 'newsletter', 'suscripcion', 'Confirma tu suscripción a la newsletter de KomaDeck', 'Confirma tu suscripción',
  'Pulsa el botón para empezar a recibir las novedades de KomaDeck.'),
 ('Aviso al equipo de una consulta de soporte', 'soporte', 'soporte_aviso', 'Consulta T-{{numero}}: {{asunto}}', null, ''),
 ('Respuesta a una consulta de soporte', 'soporte', 'soporte_respuesta', 'Re: {{asunto}} [T-{{numero}}]', 'Respuesta a tu consulta T-{{numero}}',
  'Si necesitas algo más, responde a este correo o escríbenos desde tu cuenta.'),
 ('Entrada de la Academia a la newsletter', 'newsletter', 'newsletter_entrada', 'Novedades de KomaDeck: {{titulo}}', null, 'Leer en la Academia')
on conflict (auto_event) where auto_event is not null do nothing;

-- Cola de correos automáticos: cada aviso se envía una sola vez.
create table if not exists public.email_events (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  ref text not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table public.email_events enable row level security;
revoke all on public.email_events from anon, authenticated;

create or replace function private.queue_email()
returns trigger language plpgsql security definer set search_path = '' as $$
declare eid uuid;
begin
  insert into public.email_events (event, ref) values (tg_argv[0], new.id::text) returning id into eid;
  perform net.http_post(
    url := 'https://hadxwluaoglqfhhcraka.supabase.co/functions/v1/correos',
    body := jsonb_build_object('type', 'evento', 'id', eid),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 10000);
  return new;
end $$;
revoke all on function private.queue_email() from public, anon, authenticated;

-- Bienvenida: cuando la cuenta confirma su email (la función comprueba que sea de artista).
drop trigger if exists correo_bienvenida on auth.users;
create trigger correo_bienvenida after update of email_confirmed_at on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function private.queue_email('artist_signup');

-- Artista verificado por el equipo.
drop trigger if exists correo_verificado on public.profiles;
create trigger correo_verificado after update of verified on public.profiles
  for each row when (new.verified and not old.verified and new.role = 'artist')
  execute function private.queue_email('artist_verified');

-- Mes gratis canjeado con puntos.
drop trigger if exists correo_mes_gratis on public.points_ledger;
create trigger correo_mes_gratis after insert on public.points_ledger
  for each row when (new.kind = 'redeem')
  execute function private.queue_email('free_month');
