-- 15 · Comprobación del rol de equipo hecha por el servidor (la web no se fía del rol que tenga en memoria)
create or replace function public.soy_equipo()
returns boolean language sql stable security definer set search_path = '' as $$ select private.is_team() $$;
revoke all on function public.soy_equipo() from public, anon;
grant execute on function public.soy_equipo() to authenticated;
