-- RythuSetu PostgreSQL Schema for Supabase
-- Run this in your Supabase SQL Editor to create tables, RLS policies,
-- the crop-photos storage bucket, and realistic regional seed data.

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type user_role as enum ('farmer', 'consumer', 'bulk', 'coordinator');
exception when duplicate_object then null; end $$;

do $$ begin
  create type produce_category as enum ('vegetables', 'fruits');
exception when duplicate_object then null; end $$;

do $$ begin
  create type listing_status as enum ('active', 'sold_out', 'paused');
exception when duplicate_object then null; end $$;

do $$ begin
  create type quote_status as enum ('pending', 'accepted', 'declined');
exception when duplicate_object then null; end $$;

do $$ begin
  create type pool_status as enum ('open', 'accepted', 'picked_up', 'out_for_delivery', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fulfillment_type as enum ('self_pickup', 'transporter_delivery');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('online', 'cod');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending', 'paid', 'cod_pending', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum ('placed', 'picked_up', 'out_for_delivery', 'ready_for_pickup', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type cod_settlement_status as enum ('not_applicable', 'pending_collection', 'collected_by_coordinator', 'handed_over_eod', 'confirmed_by_farmer');
exception when duplicate_object then null; end $$;

-- Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null,
  full_name text not null,
  phone text not null unique,
  village text not null default '',
  mandal text not null,
  business_name text,
  vehicle_type text,
  vehicle_number text,
  is_verified boolean not null default false,
  language_pref text not null default 'en' check (language_pref in ('en', 'te', 'hi')),
  created_at timestamptz not null default now()
);

create table if not exists public.daily_prices (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  item_name_en text not null,
  item_name_te text not null,
  item_name_hi text not null,
  category produce_category not null,
  image_url text not null,
  today_price_per_kg numeric(10, 2) not null check (today_price_per_kg > 0),
  price_date date not null default current_date
);

create table if not exists public.hotspots (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  mandal text not null,
  district text not null,
  address text not null,
  base_vehicle_cost numeric(10, 2) not null default 600
);

create table if not exists public.produce_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  category produce_category not null,
  variety text not null,
  price_per_kg numeric(10, 2) not null check (price_per_kg > 0),
  qty_available_kg numeric(10, 2) not null check (qty_available_kg >= 0),
  village text not null,
  mandal text not null,
  seller_phone text not null,
  photo_url text not null,
  cod_enabled boolean not null default true,
  is_reseller_listing boolean not null default false,
  status listing_status not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.bulk_quotations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.produce_listings(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  offered_price_per_kg numeric(10, 2) not null check (offered_price_per_kg > 0),
  requested_qty_kg numeric(10, 2) not null check (requested_qty_kg > 0),
  note text not null default '',
  status quote_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.transport_pools (
  id uuid primary key default gen_random_uuid(),
  mandal text not null,
  hotspot_id uuid not null references public.hotspots(id),
  hotspot_name text not null,
  pickup_date date not null,
  estimated_vehicle_cost numeric(10, 2) not null check (estimated_vehicle_cost > 0),
  solo_transport_cost numeric(10, 2) not null default 450,
  total_weight_kg numeric(10, 2) not null default 0,
  coordinator_id uuid references public.profiles(id),
  status pool_status not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.pool_members (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.transport_pools(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  village text not null,
  weight_kg numeric(10, 2) not null check (weight_kg > 0),
  joined_at timestamptz not null default now(),
  unique (pool_id, farmer_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.produce_listings(id),
  seller_id uuid not null references public.profiles(id),
  buyer_id uuid not null references public.profiles(id),
  coordinator_id uuid references public.profiles(id),
  qty_kg numeric(10, 2) not null check (qty_kg > 0),
  unit_price_per_kg numeric(10, 2) not null check (unit_price_per_kg > 0),
  delivery_fee numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null,
  fulfillment fulfillment_type not null,
  delivery_address text not null default '',
  payment_method payment_method not null,
  payment_status payment_status not null default 'pending',
  razorpay_order_id text,
  razorpay_payment_id text,
  order_status order_status not null default 'placed',
  cod_settlement cod_settlement_status not null default 'not_applicable',
  cod_collected_at timestamptz,
  cod_settled_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_listings_status_mandal on public.produce_listings(status, mandal);
create index if not exists idx_listings_category on public.produce_listings(category);
create index if not exists idx_listings_seller on public.produce_listings(seller_id);
create index if not exists idx_quotes_farmer on public.bulk_quotations(farmer_id);
create index if not exists idx_quotes_buyer on public.bulk_quotations(buyer_id);
create index if not exists idx_pools_mandal_status on public.transport_pools(mandal, status);
create index if not exists idx_pool_members_pool on public.pool_members(pool_id);
create index if not exists idx_orders_seller on public.orders(seller_id);
create index if not exists idx_orders_buyer on public.orders(buyer_id);
create index if not exists idx_orders_coordinator on public.orders(coordinator_id);
create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.daily_prices enable row level security;
alter table public.hotspots enable row level security;
alter table public.produce_listings enable row level security;
alter table public.bulk_quotations enable row level security;
alter table public.transport_pools enable row level security;
alter table public.pool_members enable row level security;
alter table public.orders enable row level security;
alter table public.notifications enable row level security;

-- Public read reference data
create policy "daily_prices_public_read" on public.daily_prices for select using (true);
create policy "hotspots_public_read" on public.hotspots for select using (true);

-- Profiles
create policy "profiles_authenticated_read" on public.profiles for select using (auth.role() = 'authenticated' or true);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Produce listings
create policy "listings_public_read" on public.produce_listings for select using (true);
create policy "listings_insert_own" on public.produce_listings for insert with check (auth.uid() = seller_id);
create policy "listings_update_own" on public.produce_listings for update using (auth.uid() = seller_id);

-- Bulk quotations
create policy "quotes_read_participants" on public.bulk_quotations for select
  using (auth.uid() = farmer_id or auth.uid() = buyer_id);
create policy "quotes_insert_buyer" on public.bulk_quotations for insert
  with check (auth.uid() = buyer_id);
create policy "quotes_update_farmer" on public.bulk_quotations for update
  using (auth.uid() = farmer_id or auth.uid() = buyer_id);

-- Transport pools & members
create policy "pools_read_all" on public.transport_pools for select using (true);
create policy "pools_insert_auth" on public.transport_pools for insert with check (auth.role() = 'authenticated');
create policy "pools_update_auth" on public.transport_pools for update using (auth.role() = 'authenticated');

create policy "pool_members_read_all" on public.pool_members for select using (true);
create policy "pool_members_insert_own" on public.pool_members for insert with check (auth.uid() = farmer_id);

-- Orders
create policy "orders_read_participants" on public.orders for select
  using (auth.uid() = seller_id or auth.uid() = buyer_id or auth.uid() = coordinator_id or (fulfillment = 'transporter_delivery' and coordinator_id is null));
create policy "orders_insert_buyer" on public.orders for insert
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);
create policy "orders_update_participants" on public.orders for update
  using (auth.uid() = seller_id or auth.uid() = buyer_id or auth.uid() = coordinator_id or coordinator_id is null);

-- Notifications
create policy "notifications_read_own" on public.notifications for select using (auth.uid() = user_id);
create policy "notifications_insert_auth" on public.notifications for insert with check (auth.role() = 'authenticated');
create policy "notifications_update_own" on public.notifications for update using (auth.uid() = user_id);

-- Storage bucket: crop-photos
insert into storage.buckets (id, name, public)
values ('crop-photos', 'crop-photos', true)
on conflict (id) do nothing;

create policy "crop_photos_public_read"
  on storage.objects for select
  using (bucket_id = 'crop-photos');

create policy "crop_photos_auth_upload"
  on storage.objects for insert
  with check (bucket_id = 'crop-photos' and auth.role() = 'authenticated');

-- Seed Data: Daily Visual Price Board
insert into public.daily_prices (slug, item_name_en, item_name_te, item_name_hi, category, image_url, today_price_per_kg)
values
  ('desi-tomato', 'Desi Tomato', 'నాటు టమాటా', 'देसी टमाटर', 'vegetables', '/crops/tomato.jpg', 24),
  ('kurnool-onion', 'Kurnool Onion', 'కర్నూలు ఉల్లిపాయ', 'कर्नूल प्याज', 'vegetables', '/crops/onion.jpg', 32),
  ('green-chilli', 'Green Chilli', 'పచ్చి మిర్చి', 'हरी मिर्च', 'vegetables', '/crops/chilli.jpg', 48),
  ('brinjal', 'Brinjal', 'వంకాయ', 'बैंगन', 'vegetables', '/crops/brinjal.jpg', 30),
  ('okra', 'Okra', 'బెండకాయ', 'भिंडी', 'vegetables', '/crops/okra.jpg', 36),
  ('banganapalli-mango', 'Banganapalli Mango', 'బంగినపల్లి మామిడి', 'बंगनपल्ली आम', 'fruits', '/crops/mango.jpg', 68),
  ('chakkarakeli-banana', 'Chakkarakeli Banana', 'చక్కెరకేళి అరటి', 'चक्करकेली केला', 'fruits', '/crops/banana.jpg', 42)
on conflict (slug) do update set
  today_price_per_kg = excluded.today_price_per_kg,
  price_date = current_date;

-- Seed Data: Nearby Transport Hotspots
insert into public.hotspots (name, mandal, district, address, base_vehicle_cost)
values
  ('Kotabommali Rythu Bazaar Gate', 'Kotabommali', 'Srikakulam', 'NH-16 Junction, Kotabommali', 600),
  ('Tekkali Wholesale Market Yard', 'Tekkali', 'Srikakulam', 'Old Bus Stand Road, Tekkali', 650),
  ('Srikakulam Day & Night Hub', 'Srikakulam', 'Srikakulam', 'Rythu Bazaar Main Gate, Srikakulam', 750),
  ('Vizianagaram Agro Yard', 'Vizianagaram', 'Vizianagaram', 'RTC Complex Road, Vizianagaram', 900),
  ('Visakhapatnam MVP Rythu Hub', 'Visakhapatnam', 'Visakhapatnam', 'Sector 4 Market Yard, MVP Colony', 1200)
on conflict (name) do nothing;
