-- Correos automáticos: disparadores que llaman a la función «correos» (pg_net).
create extension if not exists pg_net;

alter table public.newsletter_subscribers add column if not exists confirm_sent_at timestamptz;

create or replace function private.call_correos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://hadxwluaoglqfhhcraka.supabase.co/functions/v1/correos',
    body := jsonb_build_object('type', tg_argv[0], 'id', new.id),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 10000
  );
  return new;
end;
$$;
revoke all on function private.call_correos() from public, anon, authenticated;

drop trigger if exists correo_contacto on public.contact_messages;
create trigger correo_contacto after insert on public.contact_messages
  for each row execute function private.call_correos('contacto');

drop trigger if exists correo_suscripcion on public.newsletter_subscribers;
create trigger correo_suscripcion after insert on public.newsletter_subscribers
  for each row execute function private.call_correos('suscripcion');
