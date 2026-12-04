import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Check,
  ChefHat,
  Clock,
  Coffee,
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  Settings,
  Sparkles,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import { MenuEditorModal } from '../components/merchant/MenuEditorModal';
import { QRCodeModal } from '../components/merchant/QRCodeModal';
import { FoodImage } from '../components/shared/FoodImage';
import { useAuth } from '../context/AuthContext';
import { useCafeData } from '../hooks/useCafeData';
import { backend, isSupabaseConfigured } from '../lib/backend';
import { formatINR, formatTimeShort } from '../lib/format';
import type { CafeTable, MenuItem, Order, OrderStatus } from '../types/cafeverse';

type MerchantSection =
  | 'overview'
  | 'live-orders'
  | 'menu'
  | 'tables'
  | 'kitchen'
  | 'history'
  | 'analytics'
  | 'settings';

const NAV_ITEMS: {
  id: MerchantSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'live-orders', label: 'Live Orders', icon: Radio },
  { id: 'menu', label: 'Menu Management', icon: UtensilsCrossed },
  { id: 'tables', label: 'Tables & QR Codes', icon: QrCode },
  { id: 'kitchen', label: 'Kitchen Status', icon: ChefHat },
  { id: 'history', label: 'Order History', icon: History },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const KANBAN_COLUMNS: {
  key: OrderStatus;
  title: string;
  dotColor: string;
}[] = [
  { key: 'PENDING_CONFIRMATION', title: 'Pending', dotColor: 'bg-amber-500' },
  { key: 'CONFIRMED', title: 'Confirmed', dotColor: 'bg-sky-500' },
  { key: 'PREPARING', title: 'Preparing', dotColor: 'bg-indigo-500' },
  { key: 'READY', title: 'Ready', dotColor: 'bg-emerald-500' },
  { key: 'COMPLETED', title: 'Completed', dotColor: 'bg-slate-400' },
];

export function MerchantApp() {
  const navigate = useNavigate();
  const { staff, logoutStaff } = useAuth();
  const { cafe, tables, categories, menuItems, orders, loading } = useCafeData();

  const [section, setSection] = useState<MerchantSection>('live-orders');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Reject order modal state
  const [rejectingOrder, setRejectingOrder] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState('Item temporarily out of stock');

  // Menu editor modal state
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Table & QR state
  const [qrModalTable, setQrModalTable] = useState<CafeTable | null>(null);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newTableZone, setNewTableZone] = useState('Main Salon');
  const [newTableCapacity, setNewTableCapacity] = useState('4');
  const [tableError, setTableError] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'REJECTED');
    const pending = orders.filter((o) => o.status === 'PENDING_CONFIRMATION');
    const confirmed = orders.filter((o) => o.status === 'CONFIRMED');
    const preparing = orders.filter((o) => o.status === 'PREPARING');
    const ready = orders.filter((o) => o.status === 'READY');
    const completed = orders.filter((o) => o.status === 'COMPLETED');
    const revenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const avgPrep =
      activeOrders.length > 0
        ? Math.round(
            activeOrders.reduce((s, o) => s + o.estimatedPrepTime, 0) /
              activeOrders.length
          )
        : 0;

    // Most popular dishes
    const dishCounts = new Map<string, { name: string; count: number; revenue: number }>();
    for (const order of activeOrders) {
      for (const item of order.items) {
        const prev = dishCounts.get(item.itemName) ?? {
          name: item.itemName,
          count: 0,
          revenue: 0,
        };
        dishCounts.set(item.itemName, {
          name: item.itemName,
          count: prev.count + item.quantity,
          revenue: prev.revenue + item.lineTotal,
        });
      }
    }
    const popularDishes = Array.from(dishCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalOrders: activeOrders.length,
      revenue,
      pendingCount: pending.length,
      confirmedCount: confirmed.length,
      preparingCount: preparing.length,
      readyCount: ready.length,
      completedCount: completed.length,
      avgPrep,
      popularDishes,
    };
  }, [orders]);

  const handleConfirmOrder = async (orderId: string) => {
    await backend.updateOrderStatus(orderId, 'CONFIRMED', 'merchant');
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingOrder) return;
    await backend.updateOrderStatus(
      rejectingOrder.id,
      'REJECTED',
      'merchant',
      rejectReason.trim() || 'Unable to fulfill at the moment'
    );
    setRejectingOrder(null);
    setRejectReason('Item temporarily out of stock');
  };

  const handleCompleteOrder = async (orderId: string) => {
    await backend.updateOrderStatus(orderId, 'COMPLETED', 'merchant');
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    await backend.updateMenuItem(item.id, { isAvailable: !item.isAvailable });
  };

  const handleSaveMenuItem = async (
    data: Omit<MenuItem, 'id' | 'cafeId' | 'sortOrder'>,
    existingId?: string
  ) => {
    if (existingId) {
      await backend.updateMenuItem(existingId, data);
    } else {
      await backend.createMenuItem(data);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    await backend.createCategory(newCategoryName);
    setNewCategoryName('');
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setTableError(null);
    if (!newTableNumber.trim()) return;
    try {
      const normalized = newTableNumber.trim().toUpperCase();
      const numPart = normalized.replace(/^T/, '').padStart(2, '0');
      await backend.createTable({
        tableNumber: normalized.startsWith('T') ? normalized : `T${numPart}`,
        displayName: `Table ${numPart}`,
        zone: newTableZone,
        capacity: Math.max(1, Number(newTableCapacity) || 4),
        isActive: true,
      });
      setNewTableNumber('');
    } catch (err) {
      setTableError(err instanceof Error ? err.message : 'Failed to add table');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] text-slate-600">
        Loading Merchant Console...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-slate-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 md:flex ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                <Coffee className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-none text-slate-900">
                  {cafe?.name}
                </p>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Merchant OS
                </p>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </span>
                {!sidebarCollapsed &&
                  item.id === 'live-orders' &&
                  metrics.pendingCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">
                      {metrics.pendingCount}
                    </span>
                  )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3 space-y-1.5">
          <Link
            to="/kitchen"
            target="_blank"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <span className="flex items-center gap-2">
              <ChefHat className="h-3.5 w-3.5 text-slate-500" />
              {!sidebarCollapsed && 'Open Kitchen KDS'}
            </span>
            {!sidebarCollapsed && <ExternalLink className="h-3 w-3 text-slate-400" />}
          </Link>
          <Link
            to="/customer?table=T08"
            target="_blank"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <span className="flex items-center gap-2">
              <QrCode className="h-3.5 w-3.5 text-slate-500" />
              {!sidebarCollapsed && 'Customer (Table 08)'}
            </span>
            {!sidebarCollapsed && <ExternalLink className="h-3 w-3 text-slate-400" />}
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-semibold text-slate-900">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:inline">
              {staff?.name} ({staff?.role})
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {isSupabaseConfigured ? 'Supabase Realtime' : 'Live Sync Active'}
            </span>
            <button
              onClick={() => {
                logoutStaff();
                navigate('/merchant/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        {/* Mobile Drawer Nav */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              className="fixed inset-0 bg-slate-950/40"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-10 w-64 bg-white p-4 shadow-xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <span className="font-semibold text-slate-900">{cafe?.name}</span>
                <button onClick={() => setMobileNavOpen(false)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSection(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        section === item.id
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">
          {/* SECTION: OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Today's Revenue"
                  value={formatINR(metrics.revenue)}
                  sub={`${metrics.totalOrders} active/completed orders`}
                />
                <StatCard
                  label="Pending Confirmations"
                  value={String(metrics.pendingCount)}
                  sub="Awaiting merchant approval"
                  highlight={metrics.pendingCount > 0}
                />
                <StatCard
                  label="In Kitchen (Confirmed + Prep)"
                  value={String(metrics.confirmedCount + metrics.preparingCount)}
                  sub={`${metrics.readyCount} ready to serve`}
                />
                <StatCard
                  label="Avg Preparation Time"
                  value={`${metrics.avgPrep} min`}
                  sub={`${metrics.completedCount} completed today`}
                />
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Popular Dishes */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Most Popular Dishes
                  </h2>
                  <div className="mt-4 divide-y divide-slate-100">
                    {metrics.popularDishes.map((dish) => (
                      <div
                        key={dish.name}
                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {dish.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {dish.count} ordered
                          </p>
                        </div>
                        <span className="text-sm font-semibold text-slate-900">
                          {formatINR(dish.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Orders */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Recent Order Activity
                    </h2>
                    <button
                      onClick={() => setSection('live-orders')}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      Open Live Board →
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {orders.slice(0, 5).map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            #{o.orderNumber} • {o.tableNumber}
                            {o.isDemo && (
                              <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                                DEMO
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {o.items.length} items • {formatTimeShort(o.createdAt)}
                          </p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                          {o.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION: LIVE ORDERS (KANBAN) */}
          {section === 'live-orders' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
              {KANBAN_COLUMNS.map((col) => {
                const colOrders = orders.filter((o) => o.status === col.key);
                return (
                  <div
                    key={col.key}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
                  >
                    <div className="mb-3 flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${col.dotColor}`} />
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                          {col.title}
                        </h2>
                      </div>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 shadow-2xs">
                        {colOrders.length}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {colOrders.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-400">
                          No {col.title.toLowerCase()} orders
                        </div>
                      ) : (
                        colOrders.map((order) => (
                          <div
                            key={order.id}
                            className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-sm font-bold text-slate-900">
                                    #{order.orderNumber}
                                  </span>
                                  <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                                    {order.tableNumber}
                                  </span>
                                  {order.isDemo && (
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">
                                      DEMO
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-[11px] text-slate-500">
                                  {formatTimeShort(order.createdAt)}
                                  {order.customerName ? ` • ${order.customerName}` : ''}
                                </p>
                              </div>
                              <span className="text-xs font-semibold text-slate-900">
                                {formatINR(order.total)}
                              </span>
                            </div>

                            <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5">
                              {order.items.map((item) => (
                                <div key={item.id} className="text-xs">
                                  <p className="font-medium text-slate-800">
                                    {item.quantity}× {item.itemName}
                                  </p>
                                  {item.customizations.length > 0 && (
                                    <p className="text-[11px] text-slate-500">
                                      {item.customizations
                                        .map((c) => c.optionLabel)
                                        .join(', ')}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>

                            {order.specialInstructions && (
                              <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                                Note: {order.specialInstructions}
                              </p>
                            )}

                            {/* Actions */}
                            {order.status === 'PENDING_CONFIRMATION' && (
                              <div className="mt-3 flex gap-2 border-t border-slate-100 pt-2.5">
                                <button
                                  onClick={() => handleConfirmOrder(order.id)}
                                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 px-2.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Confirm
                                </button>
                                <button
                                  onClick={() => setRejectingOrder(order)}
                                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                              </div>
                            )}

                            {order.status === 'READY' && (
                              <div className="mt-3 border-t border-slate-100 pt-2.5">
                                <button
                                  onClick={() => handleCompleteOrder(order.id)}
                                  className="w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                  Mark Served & Completed
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* SECTION: MENU MANAGEMENT */}
          {section === 'menu' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <form onSubmit={handleCreateCategory} className="flex gap-2">
                  <input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name..."
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    + Add Category
                  </button>
                </form>

                <button
                  onClick={() => {
                    setEditingMenuItem(null);
                    setMenuModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" />
                  Add New Dish
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Dish</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Prep</th>
                        <th className="px-4 py-3">Availability</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {menuItems.map((item) => {
                        const catName =
                          categories.find((c) => c.id === item.categoryId)?.name ??
                          '—';
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <FoodImage
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="h-11 w-11 shrink-0 rounded-lg"
                                />
                                <div>
                                  <p className="font-medium text-slate-900">
                                    {item.name}
                                    {item.isBestSeller && (
                                      <Sparkles className="ml-1.5 inline h-3.5 w-3.5 text-amber-500" />
                                    )}
                                  </p>
                                  <p className="line-clamp-1 max-w-xs text-xs text-slate-500">
                                    {item.description}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {catName}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {formatINR(item.price)}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {item.preparationTime} min
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => handleToggleAvailability(item)}
                                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                  item.isAvailable
                                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                    : 'bg-red-50 text-red-700 ring-1 ring-red-200'
                                }`}
                              >
                                {item.isAvailable ? 'Available' : 'Sold Out'}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => {
                                  setEditingMenuItem(item);
                                  setMenuModalOpen(true);
                                }}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECTION: TABLES & QR CODES */}
          {section === 'tables' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateTable}
                className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Table Number
                  </label>
                  <input
                    required
                    value={newTableNumber}
                    onChange={(e) => setNewTableNumber(e.target.value)}
                    placeholder="e.g. T13"
                    className="mt-1 w-32 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Zone
                  </label>
                  <select
                    value={newTableZone}
                    onChange={(e) => setNewTableZone(e.target.value)}
                    className="mt-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  >
                    <option>Window Lounge</option>
                    <option>Espresso Bar</option>
                    <option>Main Salon</option>
                    <option>Garden Courtyard</option>
                    <option>Private Mezzanine</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Seats
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="16"
                    value={newTableCapacity}
                    onChange={(e) => setNewTableCapacity(e.target.value)}
                    className="mt-1 w-20 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" /> Create Table & QR
                </button>
                {tableError && (
                  <p className="text-xs text-red-600">{tableError}</p>
                )}
              </form>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {tables.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            {t.displayName}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {t.zone} • {t.capacity} seats
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            backend.updateTable(t.id, { isActive: !t.isActive })
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            t.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {t.isActive ? 'QR Active' : 'Disabled'}
                        </button>
                      </div>
                      <p className="mt-2 font-mono text-[11px] text-slate-400">
                        /customer?table={t.tableNumber}
                      </p>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => setQrModalTable(t)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        View & Download QR
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION: KITCHEN STATUS */}
          {section === 'kitchen' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Live Kitchen Queue Monitor
                  </h2>
                  <p className="text-xs text-slate-500">
                    Only merchant-confirmed orders appear in the kitchen display system.
                  </p>
                </div>
                <Link
                  to="/kitchen"
                  target="_blank"
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Launch Full KDS Screen
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {(['CONFIRMED', 'PREPARING', 'READY'] as OrderStatus[]).map(
                  (st) => {
                    const list = orders.filter((o) => o.status === st);
                    return (
                      <div
                        key={st}
                        className="rounded-2xl border border-slate-200 bg-white p-4"
                      >
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {st} ({list.length})
                        </h3>
                        <div className="mt-3 space-y-2.5">
                          {list.map((o) => (
                            <div
                              key={o.id}
                              className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                            >
                              <div className="flex justify-between text-sm font-semibold">
                                <span>#{o.orderNumber}</span>
                                <span>{o.tableNumber}</span>
                              </div>
                              <p className="mt-1 text-xs text-slate-600">
                                {o.items
                                  .map((i) => `${i.quantity}× ${i.itemName}`)
                                  .join(', ')}
                              </p>
                            </div>
                          ))}
                          {list.length === 0 && (
                            <p className="text-xs text-slate-400">Queue clear</p>
                          )}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}

          {/* SECTION: ORDER HISTORY */}
          {section === 'history' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Table</th>
                      <th className="px-4 py-3">Items</th>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-mono font-semibold">
                          #{o.orderNumber}
                        </td>
                        <td className="px-4 py-3 font-medium">{o.tableNumber}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {o.items
                            .map((i) => `${i.quantity}× ${i.itemName}`)
                            .join(', ')}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatTimeShort(o.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {o.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatINR(o.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION: ANALYTICS */}
          {section === 'analytics' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Order Pipeline Breakdown
                </h2>
                <div className="mt-4 space-y-3">
                  {KANBAN_COLUMNS.map((col) => {
                    const count = orders.filter((o) => o.status === col.key).length;
                    const pct =
                      orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
                    return (
                      <div key={col.key}>
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{col.title}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${col.dotColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Top Revenue Contributors
                </h2>
                <div className="mt-4 space-y-3">
                  {metrics.popularDishes.map((dish) => {
                    const maxRev = metrics.popularDishes[0]?.revenue || 1;
                    const pct = Math.round((dish.revenue / maxRev) * 100);
                    return (
                      <div key={dish.name}>
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{dish.name}</span>
                          <span>{formatINR(dish.revenue)}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-slate-900"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SECTION: SETTINGS */}
          {section === 'settings' && (
            <div className="max-w-xl space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Backend & Real-Time Connection
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Mode:{' '}
                  <span className="font-semibold text-slate-900">
                    {isSupabaseConfigured
                      ? 'Supabase PostgreSQL + Realtime'
                      : 'Demo Mode (Shared LocalStorage + Cross-Tab BroadcastChannel)'}
                  </span>
                </p>
                {!isSupabaseConfigured && (
                  <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    To connect production Supabase, add{' '}
                    <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
                    <code className="font-mono">.env</code> and run{' '}
                    <code className="font-mono">supabase/schema.sql</code>.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Reset Demo Workspace
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Restore The Velvet Cup to its original 12 tables, 12 menu items,
                  and 5 sample demo orders.
                </p>
                <button
                  onClick={() => backend.resetDemoData()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo Data
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Reject Order Modal */}
      {rejectingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleRejectSubmit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <h3 className="text-base font-semibold text-slate-900">
              Reject Order #{rejectingOrder.orderNumber} ({rejectingOrder.tableNumber})
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              The customer will be notified immediately in real time, and this
              order will not be sent to the kitchen.
            </p>
            <label className="mt-4 block text-xs font-medium text-slate-700">
              Rejection Reason
            </label>
            <input
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectingOrder(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Menu Editor Modal */}
      <MenuEditorModal
        open={menuModalOpen}
        editingItem={editingMenuItem}
        categories={categories}
        onClose={() => setMenuModalOpen(false)}
        onSave={handleSaveMenuItem}
      />

      {/* QR Code Modal */}
      <QRCodeModal
        table={qrModalTable}
        cafeName={cafe?.name ?? 'The Velvet Cup'}
        onClose={() => setQrModalTable(null)}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-2xs ${
        highlight
          ? 'border-amber-300 bg-amber-50/60'
          : 'border-slate-200 bg-white'
      }`}
    >
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
        <Clock className="h-3 w-3" />
        {sub}
      </p>
    </div>
  );
}
