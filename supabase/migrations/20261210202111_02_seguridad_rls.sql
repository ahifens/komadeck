create function public.is_team() returns boolean
language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'team')
$$;

create function public.is_public_artist(p uuid) returns boolean
language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.profiles where id = p and role = 'artist' and verified and not suspended)
$$;

alter table public.profiles enable row level security;
alter table public.sites enable row level security;
alter table public.works enable row level security;
alter table public.commissions enable row level security;
alter table public.milestones enable row level security;
alter table public.points_ledger enable row level security;
alter table public.settings enable row level security;
alter table public.email_templates enable row level security;
alter table public.email_log enable row level security;
alter table public.audit_log enable row level security;

-- PROFILES
create policy "perfiles visibles" on public.profiles for select using (
  (role = 'artist' and verified and not suspended)
  or id = (select auth.uid())
  or (select public.is_team())
  or exists (select 1 from public.commissions c
             where (c.client = (select auth.uid()) and c.artist = profiles.id)
                or (c.artist = (select auth.uid()) and c.client = profiles.id))
);
create policy "cada uno edita su perfil" on public.profiles for update
  using (id = (select auth.uid()) or (select public.is_team()))
  with check (id = (select auth.uid()) or (select public.is_team()));
create policy "solo el equipo borra perfiles" on public.profiles for delete
  using ((select public.is_team()));

-- Rol, verificación, fundador y suspensión solo los cambia el equipo o el servidor
create function public.guard_profile_fields() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' and not public.is_team() then
    if new.role is distinct from old.role
       or new.verified is distinct from old.verified
       or new.founder is distinct from old.founder
       or new.suspended is distinct from old.suspended then
      raise exception 'No puedes cambiar estos campos de tu perfil';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_fields();

-- SITES
create policy "webs publicadas visibles" on public.sites for select using (
  (published and (select public.is_public_artist(owner)))
  or owner = (select auth.uid())
  or (select public.is_team())
);
create policy "el artista crea su web" on public.sites for insert
  with check (owner = (select auth.uid())
              and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'artist'));
create policy "el artista o el equipo editan" on public.sites for update
  using (owner = (select auth.uid()) or (select public.is_team()))
  with check (owner = (select auth.uid()) or (select public.is_team()));
create policy "solo el equipo borra webs" on public.sites for delete
  using ((select public.is_team()));

-- WORKS
create policy "trabajos publicados visibles" on public.works for select using (
  (published and exists (select 1 from public.sites s
                         where s.owner = works.owner and s.published)
            and (select public.is_public_artist(owner)))
  or owner = (select auth.uid())
  or (select public.is_team())
);
create policy "el artista sube trabajos" on public.works for insert
  with check (owner = (select auth.uid())
              and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'artist'));
create policy "el artista o el equipo editan trabajos" on public.works for update
  using (owner = (select auth.uid()) or (select public.is_team()))
  with check (owner = (select auth.uid()) or (select public.is_team()));
create policy "el artista o el equipo borran trabajos" on public.works for delete
  using (owner = (select auth.uid()) or (select public.is_team()));

-- COMMISSIONS
create policy "participantes y equipo ven encargos" on public.commissions for select using (
  client = (select auth.uid()) or artist = (select auth.uid()) or (select public.is_team())
);
create policy "el cliente solicita encargos" on public.commissions for insert
  with check (client = (select auth.uid()) and status = 'solicitud'
              and (select public.is_public_artist(artist)));
create policy "solo el equipo modifica encargos" on public.commissions for update
  using ((select public.is_team())) with check ((select public.is_team()));
create policy "solo el equipo borra encargos" on public.commissions for delete
  using ((select public.is_team()));

-- MILESTONES
create policy "participantes y equipo ven hitos" on public.milestones for select using (
  (select public.is_team())
  or exists (select 1 from public.commissions c where c.id = milestones.commission_id
             and (c.client = (select auth.uid()) or c.artist = (select auth.uid())))
);
create policy "solo el equipo gestiona hitos" on public.milestones for all
  using ((select public.is_team())) with check ((select public.is_team()));

-- POINTS
create policy "cada artista ve sus puntos" on public.points_ledger for select
  using (artist = (select auth.uid()) or (select public.is_team()));
create policy "solo el equipo anota puntos" on public.points_ledger for insert
  with check ((select public.is_team()));

-- SETTINGS (lectura pública: valores del programa de puntos, etc.)
create policy "ajustes visibles" on public.settings for select using (true);
create policy "solo el equipo cambia ajustes" on public.settings for update
  using ((select public.is_team())) with check ((select public.is_team()));

-- EMAIL Y AUDITORÍA: solo equipo
create policy "equipo gestiona plantillas" on public.email_templates for all
  using ((select public.is_team())) with check ((select public.is_team()));
create policy "equipo ve historial de correos" on public.email_log for select
  using ((select public.is_team()));
create policy "equipo anota correos" on public.email_log for insert
  with check ((select public.is_team()));
create policy "equipo ve auditoria" on public.audit_log for select
  using ((select public.is_team()));
create policy "equipo anota auditoria" on public.audit_log for insert
  with check ((select public.is_team()) and actor = (select auth.uid()));

-- Saldo de puntos calculado (respeta RLS de quien consulta)
create view public.points_balance with (security_invoker = true) as
  select artist, coalesce(sum(points),0)::int as balance
  from public.points_ledger group by artist;
