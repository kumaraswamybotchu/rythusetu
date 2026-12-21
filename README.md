# RythuSetu — Direct Farm-to-Market Marketplace

Full-stack Next.js (App Router + TypeScript) + Tailwind CSS + Supabase agricultural marketplace built to reduce intermediaries by connecting **Farmers**, **Consumers**, **Large Scale Consumers (Bulk Buyers & Resellers)**, and **Coordinators (Transporters)** directly.

## Core Pillars

1. **Visual Price Board** — Today's reference ₹/kg price with crop photos and instant **English | తెలుగు | हिन्दी** names.
2. **Nearby Hotspots & Auto-Grouped Shared Transport** — Neighboring farmers in the same Village/Mandal pool loads to split vehicle costs.
3. **Flexible Direct Trading** — Direct farmer-to-consumer sales, bulk price quotations, reseller listings, and Self-Pickup vs Transporter Delivery.
4. **Farmer-First Accessibility** — Mobile + OTP login only for farmers, Online Payment Gateway (Razorpay Test Mode / sandbox fallback) + Cash on Delivery (COD) with End-of-Day transporter settlement.

## Demo Accounts (Local Mode)

Works out of the box without `.env.local` keys (persisted in `localStorage` with realistic Srikakulam / Vizianagaram / Visakhapatnam seed data):

| Role | Mobile Number | Auth |
| --- | --- | --- |
| Farmer | `9848011223` | OTP: `123456` |
| Consumer | `9000155667` | Password: `demo1234` |
| Large Scale Consumer | `9701266778` | Password: `demo1234` |
| Coordinator (Transporter) | `9866077889` | Password: `demo1234` |

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and optionally add your Supabase and Razorpay Test Mode credentials.
3. Run `supabase/schema.sql` in your Supabase SQL Editor to create all tables, enums, indexes, RLS policies, the `crop-photos` storage bucket, and seed data.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Verify production build:
   ```bash
   npm run typecheck
   npm run build
   ```
