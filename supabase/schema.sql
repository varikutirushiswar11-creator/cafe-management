-- ============================================================================
-- CAFÉVERSE — Shared PostgreSQL / Supabase Schema
-- ============================================================================
-- Single source of truth for Customer (/customer), Merchant (/merchant),
-- and Kitchen Display System (/kitchen).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. CAFÉS
CREATE TABLE IF NOT EXISTS public.cafes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  location TEXT NOT NULL DEFAULT '',
  opening_hours TEXT NOT NULL DEFAULT '08:00 AM – 11:00 PM',
  is_open BOOLEAN NOT NULL DEFAULT true,
  currency TEXT NOT NULL DEFAULT 'INR',
  tax_rate NUMERIC(5,4) NOT NULL DEFAULT 0.0500, -- 5% GST
  branding JSONB NOT NULL DEFAULT '{}'::jsonb,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. TABLES & QR TOKENS
CREATE TABLE IF NOT EXISTS public.tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  table_number TEXT NOT NULL, -- e.g. 'T01', 'T08'
  display_name TEXT NOT NULL, -- e.g. 'Table 01', 'Table 08'
  zone TEXT NOT NULL DEFAULT 'Main Lounge',
  capacity INTEGER NOT NULL DEFAULT 4 CHECK (capacity > 0),
  qr_token TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cafe_id, table_number)
);

CREATE INDEX IF NOT EXISTS idx_tables_cafe_active ON public.tables(cafe_id, is_active);
CREATE INDEX IF NOT EXISTS idx_tables_qr_token ON public.tables(qr_token);

-- 3. MENU CATEGORIES
CREATE TABLE IF NOT EXISTS public.menu_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cafe_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_menu_categories_cafe_sort ON public.menu_categories(cafe_id, sort_order);

-- 4. MENU ITEMS
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.menu_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  image_url TEXT NOT NULL DEFAULT '',
  preparation_time INTEGER NOT NULL DEFAULT 8 CHECK (preparation_time > 0), -- minutes
  dietary_type TEXT NOT NULL DEFAULT 'veg' CHECK (dietary_type IN ('veg', 'non_veg', 'vegan')),
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_best_seller BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_seasonal BOOLEAN NOT NULL DEFAULT false,
  customizations JSONB NOT NULL DEFAULT '[]'::jsonb,
  add_ons JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_menu_items_cafe_cat ON public.menu_items(cafe_id, category_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_available ON public.menu_items(cafe_id, is_available);

-- 5. ORDERS (Single Source of Truth)
CREATE TYPE order_status AS ENUM (
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'COMPLETED',
  'REJECTED'
);

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.tables(id),
  table_number TEXT NOT NULL,
  order_number INTEGER NOT NULL,
  customer_name TEXT,
  access_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
  status order_status NOT NULL DEFAULT 'PENDING_CONFIRMATION',
  rejection_reason TEXT,
  special_instructions TEXT,
  subtotal NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
  tax NUMERIC(10,2) NOT NULL CHECK (tax >= 0),
  total NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  estimated_prep_time INTEGER NOT NULL DEFAULT 12,
  is_demo BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at TIMESTAMPTZ,
  preparing_at TIMESTAMPTZ,
  ready_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  UNIQUE (cafe_id, order_number)
);

CREATE INDEX IF NOT EXISTS idx_orders_cafe_status ON public.orders(cafe_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_table ON public.orders(table_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(cafe_id, created_at DESC);

-- 6. ORDER ITEMS (Snapshot of item_name and unit_price)
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  customizations JSONB NOT NULL DEFAULT '[]'::jsonb,
  add_ons JSONB NOT NULL DEFAULT '[]'::jsonb,
  special_instructions TEXT,
  line_total NUMERIC(10,2) NOT NULL CHECK (line_total >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- 7. ORDER STATUS HISTORY (Audit Trail)
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status order_status,
  new_status order_status NOT NULL,
  changed_by TEXT NOT NULL, -- 'customer' | 'merchant' | 'kitchen'
  note TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history(order_id, changed_at);

-- 8. STAFF ROLES (For Supabase Auth users accessing Merchant & Kitchen)
CREATE TABLE IF NOT EXISTS public.cafe_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('merchant', 'kitchen')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, cafe_id)
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.cafes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cafe_staff ENABLE ROW LEVEL SECURITY;

-- Public read for active cafe, tables, categories, and menu items
CREATE POLICY "Public read cafes" ON public.cafes FOR SELECT USING (true);
CREATE POLICY "Public read active tables" ON public.tables FOR SELECT USING (is_active = true);
CREATE POLICY "Public read categories" ON public.menu_categories FOR SELECT USING (true);
CREATE POLICY "Public read menu items" ON public.menu_items FOR SELECT USING (true);

-- Customers can create orders for active tables only with PENDING_CONFIRMATION
CREATE POLICY "Customers insert pending orders" ON public.orders
  FOR INSERT WITH CHECK (
    status = 'PENDING_CONFIRMATION'
    AND EXISTS (
      SELECT 1 FROM public.tables t
      WHERE t.id = table_id AND t.cafe_id = cafe_id AND t.is_active = true
    )
  );

-- Staff can read/update orders for their assigned cafe
CREATE POLICY "Staff read cafe orders" ON public.orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff s
      WHERE s.user_id = auth.uid() AND s.cafe_id = orders.cafe_id
    )
  );

CREATE POLICY "Staff update cafe orders" ON public.orders
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff s
      WHERE s.user_id = auth.uid() AND s.cafe_id = orders.cafe_id
    )
  );

-- Merchants can manage menu & tables for their assigned cafe
CREATE POLICY "Merchant manage menu" ON public.menu_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff s
      WHERE s.user_id = auth.uid() AND s.cafe_id = menu_items.cafe_id AND s.role = 'merchant'
    )
  );

CREATE POLICY "Merchant manage tables" ON public.tables
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff s
      WHERE s.user_id = auth.uid() AND s.cafe_id = tables.cafe_id AND s.role = 'merchant'
    )
  );

-- ============================================================================
-- REALTIME PUBLICATION
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.menu_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tables;
