-- 14 · Endurecer permisos (IDOR y campos protegidos)

-- 1) Ningún visitante ni usuario puede vaciar tablas, crear disparadores ni referencias.
do $$ declare t record; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
           where n.nspname='public' and c.relkind in ('r','v') loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t.relname);
    -- Los visitantes sin sesión no escriben en ninguna tabla salvo las dos de abajo.
    execute format('revoke insert, update, delete on public.%I from anon', t.relname);
  end loop;
end $$;
grant insert on public.contact_messages, public.newsletter_subscribers to anon;
revoke insert, update, delete on public.points_balance from authenticated;

-- 2) Perfiles: los datos de cobro, fiscales y de plan no se pueden leer desde la web pública.
revoke select on public.profiles from anon, authenticated;
grant select (id, username, display_name, role, bio, avatar_path, verified, founder, suspended, created_at)
  on public.profiles to anon, authenticated;

-- El equipo los ve a través de esta función, que comprueba el rol en el servidor.
create or replace function public.team_profiles()
returns table (id uuid, username text, display_name text, role public.user_role, verified boolean, plan text,
               suspended boolean, payouts_enabled boolean, stripe_account_id text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.role, p.verified, p.plan, p.suspended, p.payouts_enabled,
         p.stripe_account_id, p.created_at
  from public.profiles p where private.is_team() order by p.created_at desc limit 1000
$$;
revoke all on function public.team_profiles() from public, anon;
grant execute on function public.team_profiles() to authenticated;

-- 3) Nadie (salvo el equipo) puede cambiarse el rol, la verificación, el plan, la suspensión
--    ni los datos de cobro, ni el identificador del perfil. Refuerzo del disparador existente.
create or replace function public.guard_profile_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') and not private.is_team() then
    if new.id is distinct from old.id
       or new.role is distinct from old.role
       or new.verified is distinct from old.verified
       or new.founder is distinct from old.founder
       or new.plan is distinct from old.plan
       or new.suspended is distinct from old.suspended
       or new.stripe_account_id is distinct from old.stripe_account_id
       or new.payouts_enabled is distinct from old.payouts_enabled
       or new.fee_bps is distinct from old.fee_bps
       or new.created_at is distinct from old.created_at then
      raise exception 'No puedes cambiar estos campos de tu perfil';
    end if;
  end if;
  return new;
end $$;

-- 4) Trabajos: un artista solo puede apuntar a imágenes de su propia carpeta.
drop policy if exists "el artista sube trabajos" on public.works;
create policy "el artista sube trabajos" on public.works for insert to authenticated
  with check (owner = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'artist' and not p.suspended)
    and (original_path is null or original_path like (select auth.uid())::text || '/%')
    and (public_path is null or public_path like (select auth.uid())::text || '/%'));
drop policy if exists "el artista o el equipo editan trabajos" on public.works;
create policy "el artista o el equipo editan trabajos" on public.works for update to authenticated
  using (owner = (select auth.uid()) or (select private.is_team()))
  with check ((select private.is_team()) or (owner = (select auth.uid())
    and (original_path is null or original_path like (select auth.uid())::text || '/%')
    and (public_path is null or public_path like (select auth.uid())::text || '/%')));
