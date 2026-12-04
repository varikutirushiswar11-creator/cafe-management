import { DemoLocalAdapter } from './demoLocalAdapter';
import { SupabaseAdapter } from './supabaseAdapter';
import type { BackendAdapter, RealtimeEventType } from './types';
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

function isMissingSchemaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('schema cache') ||
    msg.includes('does not exist') ||
    msg.includes('PGRST205') ||
    msg.includes('Cafe not found in Supabase')
  );
}

/**
 * Wraps SupabaseAdapter with an automatic fallback to DemoLocalAdapter
 * if the Supabase database schema/seed has not been initialized yet.
 */
export class ResilientBackendAdapter implements BackendAdapter {
  private primary: SupabaseAdapter;
  private fallback: DemoLocalAdapter;
  private useFallback = false;
  public schemaMissing = false;

  constructor(url: string, anonKey: string, cafeSlug: string) {
    this.primary = new SupabaseAdapter(url, anonKey, cafeSlug);
    this.fallback = new DemoLocalAdapter();
  }

  get mode(): 'supabase' | 'demo-local' {
    return this.useFallback ? 'demo-local' : 'supabase';
  }

  private async run<T>(
    primaryFn: () => Promise<T>,
    fallbackFn: () => Promise<T>
  ): Promise<T> {
    if (this.useFallback) return fallbackFn();
    try {
      return await primaryFn();
    } catch (err) {
      if (isMissingSchemaError(err)) {
        this.useFallback = true;
        this.schemaMissing = true;
        return fallbackFn();
      }
      throw err;
    }
  }

  getCafe(): Promise<Cafe> {
    return this.run(() => this.primary.getCafe(), () => this.fallback.getCafe());
  }

  getTables(): Promise<CafeTable[]> {
    return this.run(() => this.primary.getTables(), () => this.fallback.getTables());
  }

  resolveTableByNumber(tableNumber: string): Promise<CafeTable | null> {
    return this.run(
      () => this.primary.resolveTableByNumber(tableNumber),
      () => this.fallback.resolveTableByNumber(tableNumber)
    );
  }

  createTable(
    input: Omit<CafeTable, 'id' | 'cafeId' | 'qrToken'>
  ): Promise<CafeTable> {
    return this.run(
      () => this.primary.createTable(input),
      () => this.fallback.createTable(input)
    );
  }

  updateTable(id: string, patch: Partial<CafeTable>): Promise<CafeTable> {
    return this.run(
      () => this.primary.updateTable(id, patch),
      () => this.fallback.updateTable(id, patch)
    );
  }

  getCategories(): Promise<MenuCategory[]> {
    return this.run(
      () => this.primary.getCategories(),
      () => this.fallback.getCategories()
    );
  }

  createCategory(name: string): Promise<MenuCategory> {
    return this.run(
      () => this.primary.createCategory(name),
      () => this.fallback.createCategory(name)
    );
  }

  getMenuItems(): Promise<MenuItem[]> {
    return this.run(
      () => this.primary.getMenuItems(),
      () => this.fallback.getMenuItems()
    );
  }

  createMenuItem(
    input: Omit<MenuItem, 'id' | 'cafeId' | 'sortOrder'>
  ): Promise<MenuItem> {
    return this.run(
      () => this.primary.createMenuItem(input),
      () => this.fallback.createMenuItem(input)
    );
  }

  updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem> {
    return this.run(
      () => this.primary.updateMenuItem(id, patch),
      () => this.fallback.updateMenuItem(id, patch)
    );
  }

  getOrders(): Promise<Order[]> {
    return this.run(
      () => this.primary.getOrders(),
      () => this.fallback.getOrders()
    );
  }

  getOrderById(orderId: string): Promise<Order | null> {
    return this.run(
      () => this.primary.getOrderById(orderId),
      () => this.fallback.getOrderById(orderId)
    );
  }

  createOrder(input: CreateOrderInput): Promise<Order> {
    return this.run(
      () => this.primary.createOrder(input),
      () => this.fallback.createOrder(input)
    );
  }

  updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    changedBy: ChangedBy,
    note?: string
  ): Promise<Order> {
    return this.run(
      () => this.primary.updateOrderStatus(orderId, newStatus, changedBy, note),
      () => this.fallback.updateOrderStatus(orderId, newStatus, changedBy, note)
    );
  }

  subscribe(onChange: (event: RealtimeEventType) => void): () => void {
    const unsubPrimary = this.primary.subscribe(onChange);
    const unsubFallback = this.fallback.subscribe(onChange);
    return () => {
      unsubPrimary();
      unsubFallback();
    };
  }

  resetDemoData(): Promise<void> {
    return this.fallback.resetDemoData();
  }
}
