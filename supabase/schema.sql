-- ============================================================================
--  Hotel & Guest House Management System (HGHMS)
--  Supabase schema — run this in your project's SQL Editor
--  (Dashboard -> SQL Editor -> New query -> paste -> Run)
-- ============================================================================

-- ---------------------------------------------------------------------------
--  ENUM-like check constraints are used instead of native enums so the app
--  can evolve status values without ALTER TYPE migrations.
-- ---------------------------------------------------------------------------

-- 1. PROFILES ----------------------------------------------------------------
-- One row per auth user. `role` drives all role-based access in the UI + RLS.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null,
  role text not null default 'guest' check (role in ('admin', 'receptionist', 'guest')),
  created_at timestamptz not null default now()
);

-- 2. ROOMS -------------------------------------------------------------------
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_number text not null unique,
  type text not null check (type in ('Single', 'Double', 'Deluxe', 'Suite')),
  price numeric(10, 2) not null default 0,
  status text not null default 'available' check (status in ('available', 'occupied', 'maintenance')),
  description text,
  -- Public URLs of room photos (stored in the 'room-images' storage bucket).
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 3. GUESTS ------------------------------------------------------------------
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  -- Links a guest record to the auth user who self-registered (null for
  -- walk-in guests created by staff). Drives the guest-portal RLS policies.
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  address text,
  id_number text,
  created_at timestamptz not null default now()
);

-- 4. BOOKINGS ----------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests (id) on delete cascade,
  room_id uuid not null references public.rooms (id) on delete restrict,
  check_in_date date not null,
  check_out_date date not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'checked_in', 'checked_out', 'cancelled')),
  total_amount numeric(10, 2) not null default 0,
  created_at timestamptz not null default now()
);

-- 5. PAYMENTS ----------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  amount numeric(10, 2) not null default 0,
  method text not null default 'cash' check (method in ('cash', 'card', 'mobile')),
  status text not null default 'pending' check (status in ('paid', 'pending', 'refunded')),
  created_at timestamptz not null default now()
);

-- 6. SERVICES ----------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2) not null default 0,
  description text,
  category text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
--  Auto-create a profile row whenever a new auth user signs up.
--  SECURITY: every self-service sign-up is forced to role 'guest'. We do NOT
--  trust any role sent in the sign-up metadata, so a user cannot register (or
--  hit the API directly) to grant themselves staff/admin access. Staff roles
--  are granted only by an admin via the Settings page (profiles.role update,
--  which is gated to is_admin() by RLS).
-- ---------------------------------------------------------------------------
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
--  Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.rooms    enable row level security;
alter table public.guests   enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.services enable row level security;

-- Helper: is the current user staff (admin or receptionist)?
create or replace function public.is_staff()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'receptionist')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- PROFILES: users read/update their own; admins manage all.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self" on public.profiles
  for insert with check (id = auth.uid());

-- SECURITY: users may edit their own profile (e.g. name), but only an admin may
-- change a role. This blocks a guest from PATCHing their own row to 'admin',
-- which the row-level policy above would otherwise permit.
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

-- ROOMS / SERVICES: any authenticated user may read (guests browse rooms);
-- only staff may write.
do $$
declare t text;
begin
  foreach t in array array['rooms', 'services']
  loop
    execute format('drop policy if exists "%s_read" on public.%I;', t, t);
    execute format(
      'create policy "%s_read" on public.%I for select to authenticated using (true);',
      t, t
    );
    execute format('drop policy if exists "%s_write" on public.%I;', t, t);
    execute format(
      'create policy "%s_write" on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff());',
      t, t
    );
  end loop;
end $$;

-- Helper: does the current auth user own this guests row?
create or replace function public.owns_guest(g_id uuid)
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.guests g
    where g.id = g_id and g.user_id = auth.uid()
  );
$$;

-- GUESTS: staff manage all; a guest can see/create/update only their own
-- linked record (user_id = auth.uid()).
drop policy if exists "guests_select" on public.guests;
create policy "guests_select" on public.guests
  for select to authenticated
  using (public.is_staff() or user_id = auth.uid());

drop policy if exists "guests_insert" on public.guests;
create policy "guests_insert" on public.guests
  for insert to authenticated
  with check (public.is_staff() or user_id = auth.uid());

drop policy if exists "guests_update" on public.guests;
create policy "guests_update" on public.guests
  for update to authenticated
  using (public.is_staff() or user_id = auth.uid())
  with check (public.is_staff() or user_id = auth.uid());

drop policy if exists "guests_delete" on public.guests;
create policy "guests_delete" on public.guests
  for delete to authenticated using (public.is_staff());

-- BOOKINGS: staff manage all; a guest can read + create bookings only for
-- their own linked guest record, and cancel (update) their own.
drop policy if exists "bookings_select" on public.bookings;
create policy "bookings_select" on public.bookings
  for select to authenticated
  using (public.is_staff() or public.owns_guest(guest_id));

drop policy if exists "bookings_insert" on public.bookings;
create policy "bookings_insert" on public.bookings
  for insert to authenticated
  with check (public.is_staff() or public.owns_guest(guest_id));

drop policy if exists "bookings_update" on public.bookings;
create policy "bookings_update" on public.bookings
  for update to authenticated
  using (public.is_staff() or public.owns_guest(guest_id))
  with check (public.is_staff() or public.owns_guest(guest_id));

drop policy if exists "bookings_delete" on public.bookings;
create policy "bookings_delete" on public.bookings
  for delete to authenticated using (public.is_staff());

-- PAYMENTS: staff manage all; a guest may read payments for their own bookings.
drop policy if exists "payments_select" on public.payments;
create policy "payments_select" on public.payments
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.bookings b
      where b.id = payments.booking_id and public.owns_guest(b.guest_id)
    )
  );

drop policy if exists "payments_write" on public.payments;
create policy "payments_write" on public.payments
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- A guest may record a payment for their own booking (simulated card checkout).
drop policy if exists "payments_guest_insert" on public.payments;
create policy "payments_guest_insert" on public.payments
  for insert to authenticated
  with check (
    public.is_staff()
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id and public.owns_guest(b.guest_id)
    )
  );

-- ---------------------------------------------------------------------------
--  Room availability: keep rooms.status in sync with bookings and prevent
--  double-booking. SECURITY DEFINER so guest bookings can flip room status
--  even though guests cannot write to rooms directly under RLS.
-- ---------------------------------------------------------------------------
create or replace function public.prevent_double_booking()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status in ('confirmed', 'checked_in')
     and exists (
       select 1 from public.bookings b
       where b.room_id = new.room_id
         and b.id <> new.id
         and b.status in ('confirmed', 'checked_in')
     ) then
    raise exception 'This room is already booked.';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_double_booking_ins on public.bookings;
create trigger prevent_double_booking_ins
  before insert on public.bookings
  for each row execute function public.prevent_double_booking();

create or replace function public.sync_room_status()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  target_room uuid := coalesce(new.room_id, old.room_id);
  active_count int;
begin
  select count(*) into active_count
  from public.bookings
  where room_id = target_room
    and status in ('confirmed', 'checked_in');

  update public.rooms
  set status = case when active_count > 0 then 'occupied' else 'available' end
  where id = target_room
    and status <> 'maintenance';

  return null;
end;
$$;

drop trigger if exists sync_room_status_ins on public.bookings;
create trigger sync_room_status_ins
  after insert on public.bookings
  for each row execute function public.sync_room_status();

drop trigger if exists sync_room_status_upd on public.bookings;
create trigger sync_room_status_upd
  after update on public.bookings
  for each row execute function public.sync_room_status();

drop trigger if exists sync_room_status_del on public.bookings;
create trigger sync_room_status_del
  after delete on public.bookings
  for each row execute function public.sync_room_status();

-- ---------------------------------------------------------------------------
--  Optional seed data (rooms + services). Comment out if not wanted.
-- ---------------------------------------------------------------------------
-- Prices are in FCFA (Central African CFA franc).
insert into public.rooms (room_number, type, price, status, description)
values
  ('101', 'Single', 20000, 'available', 'Cozy single room with garden view'),
  ('102', 'Double', 35000, 'available', 'Spacious double room, city view'),
  ('201', 'Deluxe', 65000, 'available', 'Deluxe room with balcony'),
  ('202', 'Suite', 120000, 'available', 'Executive suite with lounge')
on conflict (room_number) do nothing;

insert into public.services (name, price, description, category)
values
  ('Room Service', 8000, 'In-room dining service', 'Food & Beverage'),
  ('Laundry', 5000, 'Wash and press per load', 'Housekeeping'),
  ('Airport Shuttle', 15000, 'One-way transfer', 'Transport'),
  ('Spa Session', 30000, '60-minute massage', 'Wellness')
on conflict do nothing;

-- ---------------------------------------------------------------------------
--  Storage: public bucket for room photos.
--  Anyone can view (so guests see photos); only staff can upload/delete.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('room-images', 'room-images', true)
on conflict (id) do nothing;

drop policy if exists "room_images_read" on storage.objects;
create policy "room_images_read" on storage.objects
  for select using (bucket_id = 'room-images');

drop policy if exists "room_images_insert" on storage.objects;
create policy "room_images_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'room-images' and public.is_staff());

drop policy if exists "room_images_delete" on storage.objects;
create policy "room_images_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'room-images' and public.is_staff());
