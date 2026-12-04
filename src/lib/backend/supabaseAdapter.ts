import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SEED_CAFE } from '../../data/seedData';
import type {
  Cafe,
  CafeTable,
  ChangedBy,
  CreateOrderInput,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
} from '../../types/cafeverse';
import type { BackendAdapter, RealtimeEventType } from './types';

export class SupabaseAdapter implements BackendAdapter {
  readonly mode = 'supabase' as const;
  private client: SupabaseClient;
  private cafeSlug: string;
  private cachedCafeId: string | null = null;

  constructor(url: string, anonKey: string, cafeSlug = 'the-velvet-cup') {
    this.client = createClient(url, anonKey);
    this.cafeSlug = cafeSlug;
  }

  async getCafe(): Promise<Cafe> {
    const { data, error } = await this.client
      .from('cafes')
      .select('*')
      .eq('slug', this.cafeSlug)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Cafe not found in Supabase');
    }
    this.cachedCafeId = data.id;
    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      tagline: data.branding?.tagline ?? SEED_CAFE.tagline,
      location: data.location,
      openingHours: data.opening_hours,
      isOpen: data.is_open,
      currency: data.currency,
      taxRate: Number(data.tax_rate),
      heroImageUrl: data.branding?.heroImageUrl ?? SEED_CAFE.heroImageUrl,
    };
  }

  private async getCafeId(): Promise<string> {
    if (this.cachedCafeId) return this.cachedCafeId;
    const cafe = await this.getCafe();
    return cafe.id;
  }

  async getTables(): Promise<CafeTable[]> {
    const cafeId = await this.getCafeId();
    const { data, error } = await this.client
      .from('tables')
      .select('*')
      .eq('cafe_id', cafeId)
      .order('table_number');
    if (error) throw new Error(error.message);
    return (data ?? []).map((t) => ({
      id: t.id,
      cafeId: t.cafe_id,
      tableNumber: t.table_number,
      displayName: t.display_name,
      zone: t.zone,
      capacity: t.capacity,
      qrToken: t.qr_token,
      isActive: t.is_active,
    }));
  }

  async resolveTableByNumber(tableNumber: string): Promise<CafeTable | null> {
    const cafeId = await this.getCafeId();
    const { data, error } = await this.client
      .from('tables')
      .select('*')
      .eq('cafe_id', cafeId)
      .eq('table_number', tableNumber.trim().toUpperCase())
      .eq('is_active', true)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      cafeId: data.cafe_id,
      tableNumber: data.table_number,
      displayName: data.display_name,
      zone: data.zone,
      capacity: data.capacity,
      qrToken: data.qr_token,
      isActive: data.is_active,
    };
  }

  async createTable(
    input: Omit<CafeTable, 'id' | 'cafeId' | 'qrToken'>
  ): Promise<CafeTable> {
    const cafeId = await this.getCafeId();
    const qrToken = `vc-${input.tableNumber.toLowerCase()}-${Date.now()}`;
    const { data, error } = await this.client
      .from('tables')
      .insert({
        cafe_id: cafeId,
        table_number: input.tableNumber.toUpperCase(),
        display_name: input.displayName,
        zone: input.zone,
        capacity: input.capacity,
        qr_token: qrToken,
        is_active: input.isActive,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to create table');
    return {
      id: data.id,
      cafeId: data.cafe_id,
      tableNumber: data.table_number,
      displayName: data.display_name,
      zone: data.zone,
      capacity: data.capacity,
      qrToken: data.qr_token,
      isActive: data.is_active,
    };
  }

  async updateTable(id: string, patch: Partial<CafeTable>): Promise<CafeTable> {
    const { data, error } = await this.client
      .from('tables')
      .update({
        display_name: patch.displayName,
        zone: patch.zone,
        capacity: patch.capacity,
        is_active: patch.isActive,
      })
      .eq('id', id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to update table');
    return {
      id: data.id,
      cafeId: data.cafe_id,
      tableNumber: data.table_number,
      displayName: data.display_name,
      zone: data.zone,
      capacity: data.capacity,
      qrToken: data.qr_token,
      isActive: data.is_active,
    };
  }

  async getCategories(): Promise<MenuCategory[]> {
    const cafeId = await this.getCafeId();
    const { data, error } = await this.client
      .from('menu_categories')
      .select('*')
      .eq('cafe_id', cafeId)
      .order('sort_order');
    if (error) throw new Error(error.message);
    return (data ?? []).map((c) => ({
      id: c.id,
      cafeId: c.cafe_id,
      name: c.name,
      slug: c.slug,
      sortOrder: c.sort_order,
    }));
  }

  async createCategory(name: string): Promise<MenuCategory> {
    const cafeId = await this.getCafeId();
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const { data, error } = await this.client
      .from('menu_categories')
      .insert({ cafe_id: cafeId, name: name.trim(), slug, sort_order: 99 })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to create category');
    return {
      id: data.id,
      cafeId: data.cafe_id,
      name: data.name,
      slug: data.slug,
      sortOrder: data.sort_order,
    };
  }

  async getMenuItems(): Promise<MenuItem[]> {
    const cafeId = await this.getCafeId();
    const { data, error } = await this.client
      .from('menu_items')
      .select('*')
      .eq('cafe_id', cafeId)
      .order('sort_order');
    if (error) throw new Error(error.message);
    return (data ?? []).map((m) => ({
      id: m.id,
      cafeId: m.cafe_id,
      categoryId: m.category_id,
      name: m.name,
      description: m.description,
      price: Number(m.price),
      imageUrl: m.image_url,
      preparationTime: m.preparation_time,
      dietaryType: m.dietary_type,
      isAvailable: m.is_available,
      isBestSeller: m.is_best_seller,
      isFeatured: m.is_featured,
      isSeasonal: m.is_seasonal,
      customizations: m.customizations ?? [],
      addOns: m.add_ons ?? [],
      sortOrder: m.sort_order,
    }));
  }

  async createMenuItem(
    input: Omit<MenuItem, 'id' | 'cafeId' | 'sortOrder'>
  ): Promise<MenuItem> {
    const cafeId = await this.getCafeId();
    const { data, error } = await this.client
      .from('menu_items')
      .insert({
        cafe_id: cafeId,
        category_id: input.categoryId,
        name: input.name,
        description: input.description,
        price: input.price,
        image_url: input.imageUrl,
        preparation_time: input.preparationTime,
        dietary_type: input.dietaryType,
        is_available: input.isAvailable,
        is_best_seller: input.isBestSeller,
        is_featured: input.isFeatured,
        is_seasonal: input.isSeasonal,
        customizations: input.customizations,
        add_ons: input.addOns,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to create menu item');
    return {
      id: data.id,
      cafeId: data.cafe_id,
      categoryId: data.category_id,
      name: data.name,
      description: data.description,
      price: Number(data.price),
      imageUrl: data.image_url,
      preparationTime: data.preparation_time,
      dietaryType: data.dietary_type,
      isAvailable: data.is_available,
      isBestSeller: data.is_best_seller,
      isFeatured: data.is_featured,
      isSeasonal: data.is_seasonal,
      customizations: data.customizations ?? [],
      addOns: data.add_ons ?? [],
      sortOrder: data.sort_order,
    };
  }

  async updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem> {
    const { data, error } = await this.client
      .from('menu_items')
      .update({
        name: patch.name,
        description: patch.description,
        price: patch.price,
        category_id: patch.categoryId,
        image_url: patch.imageUrl,
        preparation_time: patch.preparationTime,
        dietary_type: patch.dietaryType,
        is_available: patch.isAvailable,
        is_best_seller: patch.isBestSeller,
        is_featured: patch.isFeatured,
        is_seasonal: patch.isSeasonal,
      })
      .eq('id', id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to update menu item');
    return {
      id: data.id,
      cafeId: data.cafe_id,
      categoryId: data.category_id,
      name: data.name,
      description: data.description,
      price: Number(data.price),
      imageUrl: data.image_url,
      preparationTime: data.preparation_time,
      dietaryType: data.dietary_type,
      isAvailable: data.is_available,
      isBestSeller: data.is_best_seller,
      isFeatured: data.is_featured,
      isSeasonal: data.is_seasonal,
      customizations: data.customizations ?? [],
      addOns: data.add_ons ?? [],
      sortOrder: data.sort_order,
    };
  }

  async getOrders(): Promise<Order[]> {
    const cafeId = await this.getCafeId();
    const { data, error } = await this.client
      .from('orders')
      .select('*, order_items(*), order_status_history(*)')
      .eq('cafe_id', cafeId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(this.mapOrderRow);
  }

  async getOrderById(orderId: string): Promise<Order | null> {
    const { data, error } = await this.client
      .from('orders')
      .select('*, order_items(*), order_status_history(*)')
      .eq('id', orderId)
      .maybeSingle();
    if (error || !data) return null;
    return this.mapOrderRow(data);
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const orderNumber = Math.floor(1050 + Math.random() * 8900);
    const { data: orderRow, error } = await this.client
      .from('orders')
      .insert({
        cafe_id: input.cafeId,
        table_id: input.tableId,
        table_number: input.tableNumber,
        order_number: orderNumber,
        customer_name: input.customerName || null,
        status: 'PENDING_CONFIRMATION',
        special_instructions: input.specialInstructions || null,
        subtotal: input.subtotal,
        tax: input.tax,
        total: input.total,
        estimated_prep_time: input.estimatedPrepTime,
        is_demo: false,
      })
      .select()
      .single();

    if (error || !orderRow) throw new Error(error?.message || 'Failed to create order');

    await this.client.from('order_items').insert(
      input.items.map((item) => ({
        order_id: orderRow.id,
        menu_item_id: item.menuItemId,
        item_name: item.itemName,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        customizations: item.customizations,
        add_ons: item.addOns,
        special_instructions: item.specialInstructions || null,
        line_total: item.lineTotal,
      }))
    );

    await this.client.from('order_status_history').insert({
      order_id: orderRow.id,
      previous_status: null,
      new_status: 'PENDING_CONFIRMATION',
      changed_by: 'customer',
    });

    const full = await this.getOrderById(orderRow.id);
    if (!full) throw new Error('Order created but could not be reloaded');
    return full;
  }

  async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    changedBy: ChangedBy,
    note?: string
  ): Promise<Order> {
    const existing = await this.getOrderById(orderId);
    if (!existing) throw new Error('Order not found');
    const now = new Date().toISOString();

    const patch: Record<string, unknown> = { status: newStatus };
    if (newStatus === 'CONFIRMED') patch.confirmed_at = now;
    if (newStatus === 'PREPARING') patch.preparing_at = now;
    if (newStatus === 'READY') patch.ready_at = now;
    if (newStatus === 'COMPLETED') patch.completed_at = now;
    if (newStatus === 'REJECTED') {
      patch.rejected_at = now;
      patch.rejection_reason = note || 'Unavailable at the moment';
    }

    const { error } = await this.client.from('orders').update(patch).eq('id', orderId);
    if (error) throw new Error(error.message);

    await this.client.from('order_status_history').insert({
      order_id: orderId,
      previous_status: existing.status,
      new_status: newStatus,
      changed_by: changedBy,
      note: note || null,
    });

    const updated = await this.getOrderById(orderId);
    if (!updated) throw new Error('Failed to reload order');
    return updated;
  }

  subscribe(onChange: (event: RealtimeEventType) => void): () => void {
    const channel = this.client
      .channel('cafeverse-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () =>
        onChange('orders')
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () =>
        onChange('menu')
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tables' }, () =>
        onChange('tables')
      )
      .subscribe();

    return () => {
      void this.client.removeChannel(channel);
    };
  }

  async resetDemoData(): Promise<void> {
    // No-op in production Supabase mode
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private mapOrderRow(row: any): Order {
    return {
      id: row.id,
      cafeId: row.cafe_id,
      tableId: row.table_id,
      tableNumber: row.table_number,
      orderNumber: row.order_number,
      customerName: row.customer_name ?? undefined,
      accessToken: row.access_token,
      status: row.status,
      rejectionReason: row.rejection_reason ?? undefined,
      specialInstructions: row.special_instructions ?? undefined,
      subtotal: Number(row.subtotal),
      tax: Number(row.tax),
      total: Number(row.total),
      estimatedPrepTime: row.estimated_prep_time,
      isDemo: row.is_demo,
      createdAt: row.created_at,
      confirmedAt: row.confirmed_at ?? undefined,
      preparingAt: row.preparing_at ?? undefined,
      readyAt: row.ready_at ?? undefined,
      completedAt: row.completed_at ?? undefined,
      rejectedAt: row.rejected_at ?? undefined,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      items: (row.order_items ?? []).map((oi: any) => ({
        id: oi.id,
        orderId: oi.order_id,
        menuItemId: oi.menu_item_id,
        itemName: oi.item_name,
        quantity: oi.quantity,
        unitPrice: Number(oi.unit_price),
        customizations: oi.customizations ?? [],
        addOns: oi.add_ons ?? [],
        specialInstructions: oi.special_instructions ?? undefined,
        lineTotal: Number(oi.line_total),
      })),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      history: (row.order_status_history ?? []).map((h: any) => ({
        id: h.id,
        orderId: h.order_id,
        previousStatus: h.previous_status,
        newStatus: h.new_status,
        changedBy: h.changed_by,
        note: h.note ?? undefined,
        changedAt: h.changed_at,
      })),
    };
  }
}
