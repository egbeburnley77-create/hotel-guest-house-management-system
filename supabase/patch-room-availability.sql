-- ============================================================================
--  PATCH — Room availability. Run in the Supabase SQL Editor if you already
--  deployed schema.sql before this change. (Fresh installs already include it.)
--
--  Keeps rooms.status in sync with bookings and prevents double-booking:
--   * A room with an active booking (confirmed or checked_in) becomes 'occupied'
--     so it disappears from the guest "Book a Room" list.
--   * When the booking is cancelled or checked out (and no other active booking
--     remains), the room returns to 'available'.
--   * A second attempt to book an already-active room is rejected.
--  Runs as SECURITY DEFINER so it works for guest bookings too (guests can't
--  write to rooms directly under RLS).
-- ============================================================================

-- 1. Reject a new active booking on a room that is already actively booked.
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

-- 2. Recompute a room's status from its bookings after any booking change.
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

  -- Never override a room that staff put into maintenance.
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

-- 3. One-time backfill so existing bookings are reflected right away.
update public.rooms r
set status = case
  when exists (
    select 1 from public.bookings b
    where b.room_id = r.id and b.status in ('confirmed', 'checked_in')
  ) then 'occupied'
  else 'available'
end
where r.status <> 'maintenance';
