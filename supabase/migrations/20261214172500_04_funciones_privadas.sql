create schema if not exists private;
grant usage on schema private to anon, authenticated;

alter function public.is_team() set schema private;
alter function public.is_public_artist(uuid) set schema private;
revoke all on function private.is_team() from public;
revoke all on function private.is_public_artist(uuid) from public;
grant execute on function private.is_team() to anon, authenticated;
grant execute on function private.is_public_artist(uuid) to anon, authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.guard_profile_fields() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.role()) = 'authenticated' and not private.is_team() then
    if new.role is distinct from old.role
       or new.verified is distinct from old.verified
       or new.founder is distinct from old.founder
       or new.suspended is distinct from old.suspended
       or new.stripe_account_id is distinct from old.stripe_account_id
       or new.payouts_enabled is distinct from old.payouts_enabled
       or new.fee_bps is distinct from old.fee_bps then
      raise exception 'No puedes cambiar estos campos de tu perfil';
    end if;
  end if;
  return new;
end $$;
