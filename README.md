# Caféverse — The Velvet Cup

A real-time café ordering ecosystem consisting of three interconnected web applications backed by a single shared database and real-time event layer:

- **Application A (`/customer`)** — Mobile-first editorial café experience with QR table identification (`?table=T08`), menu browsing, dish customization, cart checkout, and 6-step live order tracking.
- **Application B (`/merchant`)** — Linear/Stripe-inspired management dashboard for live order approval/rejection, menu & availability management, table & QR code generation (PNG + printable cards), analytics, and order history.
- **Application C (`/kitchen`)** — High-contrast dark Kitchen Display System (KDS) that receives only merchant-confirmed orders, tracks elapsed preparation timers, and pushes status updates in real time.

## Quick Start (Demo Mode with Real-Time Cross-Tab Sync)

```bash
npm install
npm run dev
```

Open the portal at `http://localhost:5173/` and launch `/customer?table=T08`, `/merchant`, and `/kitchen` in separate browser tabs. Changes propagate instantaneously across tabs via `BroadcastChannel` and shared `localStorage`.

## Connecting Production Supabase

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Restart the dev server; `src/lib/backend/index.ts` automatically switches to `SupabaseAdapter` with `postgres_changes` subscriptions.
