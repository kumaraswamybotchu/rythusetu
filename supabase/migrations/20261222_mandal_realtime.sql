-- Migration: Ensure mandal columns exist with safe defaults and enable
-- Supabase Realtime broadcasts for public.produce_listings.
-- Safe and idempotent to run in Supabase SQL Editor.

alter table if exists public.profiles
  add column if not exists mandal text default '';

alter table if exists public.produce_listings
  add column if not exists mandal text default '';

-- Enable Supabase Realtime postgres_changes on produce_listings
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'produce_listings'
  ) then
    alter publication supabase_realtime add table public.produce_listings;
  end if;
end $$;
