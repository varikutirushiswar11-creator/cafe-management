import { useCallback, useEffect, useState } from 'react';
import { backend } from '../lib/backend';
import type { RealtimeEventType } from '../lib/backend/types';
import type {
  Cafe,
  CafeTable,
  MenuCategory,
  MenuItem,
  Order,
} from '../types/cafeverse';

export interface CafeDataState {
  cafe: Cafe | null;
  tables: CafeTable[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: Order[];
  loading: boolean;
  error: string | null;
  refresh: (scope?: RealtimeEventType) => Promise<void>;
}

export function useCafeData(): CafeDataState {
  const [cafe, setCafe] = useState<Cafe | null>(null);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async (scope: RealtimeEventType = 'all') => {
    try {
      if (scope === 'all') {
        const [c, t, cats, items, ords] = await Promise.all([
          backend.getCafe(),
          backend.getTables(),
          backend.getCategories(),
          backend.getMenuItems(),
          backend.getOrders(),
        ]);
        setCafe(c);
        setTables(t);
        setCategories(cats);
        setMenuItems(items);
        setOrders(ords);
      } else if (scope === 'orders') {
        setOrders(await backend.getOrders());
      } else if (scope === 'menu') {
        const [cats, items] = await Promise.all([
          backend.getCategories(),
          backend.getMenuItems(),
        ]);
        setCategories(cats);
        setMenuItems(items);
      } else if (scope === 'tables') {
        setTables(await backend.getTables());
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load café data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll('all');
    const unsubscribe = backend.subscribe((event) => {
      void loadAll(event);
    });
    return unsubscribe;
  }, [loadAll]);

  return {
    cafe,
    tables,
    categories,
    menuItems,
    orders,
    loading,
    error,
    refresh: loadAll,
  };
}
