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

export type RealtimeEventType = 'orders' | 'menu' | 'tables' | 'all';

export interface BackendAdapter {
  readonly mode: 'supabase' | 'demo-local';
  getCafe(): Promise<Cafe>;
  getTables(): Promise<CafeTable[]>;
  resolveTableByNumber(tableNumber: string): Promise<CafeTable | null>;
  createTable(input: Omit<CafeTable, 'id' | 'cafeId' | 'qrToken'>): Promise<CafeTable>;
  updateTable(id: string, patch: Partial<CafeTable>): Promise<CafeTable>;
  getCategories(): Promise<MenuCategory[]>;
  createCategory(name: string): Promise<MenuCategory>;
  getMenuItems(): Promise<MenuItem[]>;
  createMenuItem(input: Omit<MenuItem, 'id' | 'cafeId' | 'sortOrder'>): Promise<MenuItem>;
  updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem>;
  getOrders(): Promise<Order[]>;
  getOrderById(orderId: string): Promise<Order | null>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    changedBy: ChangedBy,
    note?: string
  ): Promise<Order>;
  subscribe(onChange: (event: RealtimeEventType) => void): () => void;
  resetDemoData(): Promise<void>;
}
