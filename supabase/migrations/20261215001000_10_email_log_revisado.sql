-- Avisos de correos con error: el equipo puede marcarlos como revisados (solo esa columna).
alter table public.email_log add column if not exists reviewed boolean not null default false;
create policy "equipo marca correos revisados" on public.email_log for update to authenticated
  using ((select private.is_team())) with check ((select private.is_team()));
revoke update on public.email_log from anon, authenticated;
grant update (reviewed) on public.email_log to authenticated;
