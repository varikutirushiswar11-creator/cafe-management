import {
  SEED_CAFE,
  SEED_CATEGORIES,
  SEED_DEMO_ORDERS,
  SEED_MENU_ITEMS,
  SEED_TABLES,
} from '../../data/seedData';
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

const STORAGE_KEY = 'cafeverse_shared_db_v2';
const CHANNEL_NAME = 'cafeverse_realtime_v1';

interface SharedDbState {
  cafe: Cafe;
  tables: CafeTable[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: Order[];
  nextOrderNumber: number;
}

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_CONFIRMATION: ['CONFIRMED', 'REJECTED'],
  CONFIRMED: ['PREPARING', 'REJECTED'],
  PREPARING: ['READY'],
  READY: ['COMPLETED'],
  COMPLETED: [],
  REJECTED: [],
};

function createInitialState(): SharedDbState {
  return {
    cafe: structuredClone(SEED_CAFE),
    tables: structuredClone(SEED_TABLES),
    categories: structuredClone(SEED_CATEGORIES),
    menuItems: structuredClone(SEED_MENU_ITEMS),
    orders: structuredClone(SEED_DEMO_ORDERS),
    nextOrderNumber: 1047,
  };
}

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export class DemoLocalAdapter implements BackendAdapter {
  readonly mode = 'demo-local' as const;
  private listeners = new Set<(event: RealtimeEventType) => void>();
  private channel: BroadcastChannel | null = null;

  constructor() {
    this.ensureInitialized();
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (msg) => {
        const event = (msg.data as RealtimeEventType) || 'all';
        this.listeners.forEach((cb) => cb(event));
      };
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
          this.listeners.forEach((cb) => cb('all'));
        }
      });
    }
  }

  private ensureInitialized(): SharedDbState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as SharedDbState;
      }
    } catch {
      // fall through to re-seed
    }
    const initial = createInitialState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  private readDb(): SharedDbState {
    return this.ensureInitialized();
  }

  private writeDb(state: SharedDbState, event: RealtimeEventType): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    this.listeners.forEach((cb) => cb(event));
    this.channel?.postMessage(event);
  }

  async getCafe(): Promise<Cafe> {
    return this.readDb().cafe;
  }

  async getTables(): Promise<CafeTable[]> {
    return this.readDb().tables;
  }

  async resolveTableByNumber(tableNumber: string): Promise<CafeTable | null> {
    const normalized = tableNumber.trim().toUpperCase();
    const db = this.readDb();
    const table = db.tables.find(
      (t) => t.tableNumber.toUpperCase() === normalized && t.isActive
    );
    return table ?? null;
  }

  async createTable(
    input: Omit<CafeTable, 'id' | 'cafeId' | 'qrToken'>
  ): Promise<CafeTable> {
    const db = this.readDb();
    const normalized = input.tableNumber.trim().toUpperCase();
    if (db.tables.some((t) => t.tableNumber.toUpperCase() === normalized)) {
      throw new Error(`Table ${normalized} already exists.`);
    }
    const newTable: CafeTable = {
      ...input,
      tableNumber: normalized,
      id: uid('table'),
      cafeId: db.cafe.id,
      qrToken: `vc-${normalized.toLowerCase()}-${Math.floor(10000 + Math.random() * 90000)}`,
    };
    db.tables.push(newTable);
    this.writeDb(db, 'tables');
    return newTable;
  }

  async updateTable(id: string, patch: Partial<CafeTable>): Promise<CafeTable> {
    const db = this.readDb();
    const idx = db.tables.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Table not found');
    db.tables[idx] = { ...db.tables[idx], ...patch };
    this.writeDb(db, 'tables');
    return db.tables[idx];
  }

  async getCategories(): Promise<MenuCategory[]> {
    return [...this.readDb().categories].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async createCategory(name: string): Promise<MenuCategory> {
    const db = this.readDb();
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    if (db.categories.some((c) => c.slug === slug)) {
      throw new Error(`Category "${name}" already exists.`);
    }
    const category: MenuCategory = {
      id: uid('cat'),
      cafeId: db.cafe.id,
      name: name.trim(),
      slug,
      sortOrder: db.categories.length + 1,
    };
    db.categories.push(category);
    this.writeDb(db, 'menu');
    return category;
  }

  async getMenuItems(): Promise<MenuItem[]> {
    return [...this.readDb().menuItems].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async createMenuItem(
    input: Omit<MenuItem, 'id' | 'cafeId' | 'sortOrder'>
  ): Promise<MenuItem> {
    const db = this.readDb();
    const item: MenuItem = {
      ...input,
      id: uid('item'),
      cafeId: db.cafe.id,
      sortOrder: db.menuItems.length + 1,
    };
    db.menuItems.push(item);
    this.writeDb(db, 'menu');
    return item;
  }

  async updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem> {
    const db = this.readDb();
    const idx = db.menuItems.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('Menu item not found');
    db.menuItems[idx] = { ...db.menuItems[idx], ...patch };
    this.writeDb(db, 'menu');
    return db.menuItems[idx];
  }

  async getOrders(): Promise<Order[]> {
    return [...this.readDb().orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getOrderById(orderId: string): Promise<Order | null> {
    const db = this.readDb();
    return db.orders.find((o) => o.id === orderId) ?? null;
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const db = this.readDb();
    const table = db.tables.find(
      (t) => t.id === input.tableId && t.isActive
    );
    if (!table) {
      throw new Error('This table is inactive or invalid. Please scan a valid table QR.');
    }

    const orderId = uid('order');
    const now = new Date().toISOString();
    const orderNumber = db.nextOrderNumber;
    db.nextOrderNumber += 1;

    const newOrder: Order = {
      id: orderId,
      cafeId: input.cafeId,
      tableId: table.id,
      tableNumber: table.tableNumber,
      orderNumber,
      customerName: input.customerName?.trim() || undefined,
      accessToken: uid('tok'),
      status: 'PENDING_CONFIRMATION',
      specialInstructions: input.specialInstructions?.trim() || undefined,
      subtotal: input.subtotal,
      tax: input.tax,
      total: input.total,
      estimatedPrepTime: input.estimatedPrepTime,
      isDemo: false,
      createdAt: now,
      items: input.items.map((item, index) => ({
        id: `${orderId}-item-${index + 1}`,
        orderId,
        menuItemId: item.menuItemId,
        itemName: item.itemName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        customizations: item.customizations,
        addOns: item.addOns,
        specialInstructions: item.specialInstructions,
        lineTotal: item.lineTotal,
      })),
      history: [
        {
          id: uid('hist'),
          orderId,
          previousStatus: null,
          newStatus: 'PENDING_CONFIRMATION',
          changedBy: 'customer',
          changedAt: now,
        },
      ],
    };

    db.orders.unshift(newOrder);
    this.writeDb(db, 'orders');
    return newOrder;
  }

  async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    changedBy: ChangedBy,
    note?: string
  ): Promise<Order> {
    const db = this.readDb();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found');

    const order = db.orders[idx];
    const allowed = VALID_TRANSITIONS[order.status];
    if (!allowed.includes(newStatus)) {
      throw new Error(`Cannot transition order from ${order.status} to ${newStatus}`);
    }

    if (changedBy === 'customer') {
      throw new Error('Customers are not authorized to change order status.');
    }

    const now = new Date().toISOString();
    const updated: Order = {
      ...order,
      status: newStatus,
      confirmedAt: newStatus === 'CONFIRMED' ? now : order.confirmedAt,
      preparingAt: newStatus === 'PREPARING' ? now : order.preparingAt,
      readyAt: newStatus === 'READY' ? now : order.readyAt,
      completedAt: newStatus === 'COMPLETED' ? now : order.completedAt,
      rejectedAt: newStatus === 'REJECTED' ? now : order.rejectedAt,
      rejectionReason: newStatus === 'REJECTED' ? note || 'Unavailable at the moment' : order.rejectionReason,
      history: [
        ...order.history,
        {
          id: uid('hist'),
          orderId: order.id,
          previousStatus: order.status,
          newStatus,
          changedBy,
          note,
          changedAt: now,
        },
      ],
    };

    db.orders[idx] = updated;
    this.writeDb(db, 'orders');
    return updated;
  }

  subscribe(onChange: (event: RealtimeEventType) => void): () => void {
    this.listeners.add(onChange);
    return () => {
      this.listeners.delete(onChange);
    };
  }

  async resetDemoData(): Promise<void> {
    const fresh = createInitialState();
    this.writeDb(fresh, 'all');
  }
}
