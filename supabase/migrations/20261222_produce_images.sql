-- Migration: Ensure produce-images public storage bucket and listing photo_url column
-- Safe and idempotent to run in Supabase SQL Editor.

-- 1. Listing image column (already present in schema.sql as photo_url; ensures it exists)
alter table if exists public.produce_listings
  add column if not exists photo_url text not null default '/crops/tomato.jpg';

-- 2. Public Storage bucket: produce-images (5 MB max per file, JPEG/PNG/WebP)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'produce-images',
  'produce-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- 3. Public read policy for produce-images
drop policy if exists "produce_images_public_read" on storage.objects;
create policy "produce_images_public_read"
  on storage.objects for select
  using (bucket_id = 'produce-images');

-- 4. Upload policy for produce-images (allows both signed-in and demo OTP browser uploads)
drop policy if exists "produce_images_upload" on storage.objects;
create policy "produce_images_upload"
  on storage.objects for insert
  with check (bucket_id = 'produce-images');
