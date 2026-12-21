-- Migration: Relax optional defaults on public.produce_listings so farmers
-- can post custom product names without filling optional fields or photos.
-- Safe and idempotent to run in Supabase SQL Editor.

alter table if exists public.produce_listings
  alter column category set default 'vegetables',
  alter column village set default '',
  alter column mandal set default '',
  alter column seller_phone set default '',
  alter column photo_url drop not null,
  alter column photo_url set default null;
