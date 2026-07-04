-- ============================================================================
--  PATCH — Room photos. Run in the Supabase SQL Editor if you already deployed
--  schema.sql before this change. (Fresh installs already include it.)
--
--  Adds a photos column to rooms + a public 'room-images' storage bucket that
--  everyone can view but only staff can upload to / delete from.
-- ============================================================================

-- 1. Column to hold the photo URLs.
alter table public.rooms
  add column if not exists image_urls text[] not null default '{}';

-- 2. Public bucket for the images.
insert into storage.buckets (id, name, public)
values ('room-images', 'room-images', true)
on conflict (id) do nothing;

-- 3. Access policies on the stored objects.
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
