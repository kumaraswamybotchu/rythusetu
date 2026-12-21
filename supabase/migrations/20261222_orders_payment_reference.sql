-- Migration: Add nullable payment_app and payment_reference columns on public.orders
-- Keeps payment_method strictly aligned with the ('online', 'cod') enum while
-- recording UPI app, NEFT/RTGS/IMPS rail, Net Banking bank, or UTR reference.

alter table if exists public.orders
  add column if not exists payment_app text,
  add column if not exists payment_reference text;
