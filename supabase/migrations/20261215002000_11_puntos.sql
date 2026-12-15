-- Programa de puntos: el artista canjea un mes gratis cuando llega a la cifra (definida por el equipo en settings).
create or replace function public.redeem_free_month()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  cost integer;
  bal integer;
begin
  if me is null then raise exception 'Inicia sesión.'; end if;
  if not exists (select 1 from public.profiles where id = me and role = 'artist' and not suspended) then
    raise exception 'Solo las cuentas de artista pueden canjear puntos.';
  end if;
  select (value #>> '{}')::integer into cost from public.settings where key = 'points_per_free_month';
  if cost is null or cost <= 0 then raise exception 'El programa de puntos todavía no tiene las cifras definidas.'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  select coalesce(sum(points), 0) into bal from public.points_ledger where artist = me;
  if bal < cost then raise exception 'Todavía no tienes puntos suficientes.'; end if;
  insert into public.points_ledger (artist, kind, points, note, created_by)
  values (me, 'redeem', -cost, 'Canje: 1 mes gratis', me);
  return bal - cost;
end $$;
revoke all on function public.redeem_free_month() from public, anon;
grant execute on function public.redeem_free_month() to authenticated;
