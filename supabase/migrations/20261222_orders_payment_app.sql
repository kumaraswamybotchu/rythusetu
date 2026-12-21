-- Migration: Add optional payment_app column on public.orders to store
-- selected UPI app (PhonePe, GPay, Navi, Paytm, BHIM, etc.) while keeping
-- payment_method strictly compatible with the ('online', 'cod') enum.

alter table if exists public.orders
  add column if not exists payment_app text;
