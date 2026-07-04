-- ============================================================================
--  SECURITY PATCH — run this in your Supabase SQL Editor if you already
--  deployed schema.sql before this change. (Fresh installs of schema.sql
--  already include it.)
--
--  Fixes two self-service privilege-escalation holes:
--   1. Sign-up could set any role via metadata  -> force 'guest'.
--   2. A user could PATCH their own profile role -> block unless admin.
-- ============================================================================

-- 1. Sign-ups are always guests, regardless of what the client sends.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    new.email,
    'guest'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 2. Only an admin may change a profile's role.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- auth.uid() is null for the service role (Table Editor / server-side),
  -- which is already fully trusted and needed to bootstrap the first admin.
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only an administrator can change a user role';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();
