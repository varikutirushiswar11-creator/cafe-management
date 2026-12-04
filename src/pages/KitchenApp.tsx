import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  LogOut,
  Play,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCafeData } from '../hooks/useCafeData';
import { backend } from '../lib/backend';
import { formatElapsedClock, formatTimeShort } from '../lib/format';
import type { Order, OrderStatus } from '../types/cafeverse';

type KdsFilter = 'all' | 'CONFIRMED' | 'PREPARING' | 'READY';

export function KitchenApp() {
  const navigate = useNavigate();
  const { logoutStaff } = useAuth();
  const { cafe, orders, loading } = useCafeData();
  const [filter, setFilter] = useState<KdsFilter>('all');
  const [, setTick] = useState(0);

  // Live 1-second clock tick for preparation timers
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Kitchen ONLY receives merchant-confirmed orders (CONFIRMED, PREPARING, READY)
  const kdsOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'CONFIRMED' ||
          o.status === 'PREPARING' ||
          o.status === 'READY'
      ),
    [orders]
  );

  const incoming = useMemo(
    () => kdsOrders.filter((o) => o.status === 'CONFIRMED'),
    [kdsOrders]
  );
  const preparing = useMemo(
    () => kdsOrders.filter((o) => o.status === 'PREPARING'),
    [kdsOrders]
  );
  const ready = useMemo(
    () => kdsOrders.filter((o) => o.status === 'READY'),
    [kdsOrders]
  );

  const handleTransition = async (orderId: string, next: OrderStatus) => {
    await backend.updateOrderStatus(orderId, next, 'kitchen');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0D10] text-slate-300">
        Connecting Kitchen Display System...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0D10] text-slate-100">
      {/* KDS Top Bar */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#232A35] bg-[#11151C] px-5 py-3.5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <ChefHat className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-bold tracking-tight text-white">
                {cafe?.name ?? 'The Velvet Cup'} — KDS
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                LIVE QUEUE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Confirmed orders only • Real-time sync with Merchant & Tables
            </p>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <FilterTab
            active={filter === 'all'}
            onClick={() => setFilter('all')}
            label="All Active"
            count={kdsOrders.length}
          />
          <FilterTab
            active={filter === 'CONFIRMED'}
            onClick={() => setFilter('CONFIRMED')}
            label="Incoming"
            count={incoming.length}
            accent="amber"
          />
          <FilterTab
            active={filter === 'PREPARING'}
            onClick={() => setFilter('PREPARING')}
            label="Preparing"
            count={preparing.length}
            accent="blue"
          />
          <FilterTab
            active={filter === 'READY'}
            onClick={() => setFilter('READY')}
            label="Ready for Service"
            count={ready.length}
            accent="emerald"
          />
          <button
            onClick={() => {
              logoutStaff();
              navigate('/kitchen/login');
            }}
            className="ml-2 inline-flex items-center gap-1.5 rounded-lg border border-[#2A3240] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-[#1B212B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      {/* KDS Board */}
      <main className="p-4 sm:p-6">
        {kdsOrders.length === 0 ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-dashed border-[#232A35] bg-[#14181F]/50 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500/60" />
            <h2 className="mt-4 text-2xl font-bold text-white">
              All Caught Up
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              New orders will appear here the moment the merchant confirms them.
            </p>
          </div>
        ) : filter === 'all' ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <KdsColumn
              title="1. Incoming Orders"
              subtitle="Confirmed • Ready to start"
              accentClass="border-amber-500/40 text-amber-400"
              orders={incoming}
              onTransition={handleTransition}
            />
            <KdsColumn
              title="2. Preparing"
              subtitle="Currently on station"
              accentClass="border-sky-500/40 text-sky-400"
              orders={preparing}
              onTransition={handleTransition}
            />
            <KdsColumn
              title="3. Ready for Service"
              subtitle="Awaiting table delivery"
              accentClass="border-emerald-500/40 text-emerald-400"
              orders={ready}
              onTransition={handleTransition}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {kdsOrders
              .filter((o) => o.status === filter)
              .map((order) => (
                <KitchenOrderCard
                  key={order.id}
                  order={order}
                  onTransition={handleTransition}
                />
              ))}
          </div>
        )}
      </main>
    </div>
  );
}

function FilterTab({
  active,
  onClick,
  label,
  count,
  accent,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  accent?: 'amber' | 'blue' | 'emerald';
}) {
  const badgeColor =
    accent === 'amber'
      ? 'bg-amber-500 text-slate-950'
      : accent === 'blue'
      ? 'bg-sky-500 text-slate-950'
      : accent === 'emerald'
      ? 'bg-emerald-500 text-slate-950'
      : 'bg-slate-700 text-white';

  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
        active
          ? 'bg-white text-slate-950'
          : 'border border-[#262E3B] bg-[#14181F] text-slate-300 hover:bg-[#1C222D]'
      }`}
    >
      <span>{label}</span>
      <span
        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${badgeColor}`}
      >
        {count}
      </span>
    </button>
  );
}

function KdsColumn({
  title,
  subtitle,
  accentClass,
  orders,
  onTransition,
}: {
  title: string;
  subtitle: string;
  accentClass: string;
  orders: Order[];
  onTransition: (orderId: string, next: OrderStatus) => Promise<void>;
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-[#232A35] bg-[#11151C] p-3.5">
      <div className={`mb-3.5 border-b pb-3 ${accentClass}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">{title}</h2>
          <span className="rounded-lg bg-[#1A202B] px-2.5 py-0.5 font-mono text-sm font-bold text-white">
            {orders.length}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
      </div>

      <div className="space-y-3.5">
        {orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#262E3B] py-10 text-center text-xs text-slate-500">
            No orders in this stage
          </div>
        ) : (
          orders.map((order) => (
            <KitchenOrderCard
              key={order.id}
              order={order}
              onTransition={onTransition}
            />
          ))
        )}
      </div>
    </section>
  );
}

function KitchenOrderCard({
  order,
  onTransition,
}: {
  order: Order;
  onTransition: (orderId: string, next: OrderStatus) => Promise<void>;
}) {
  const borderAccent =
    order.status === 'CONFIRMED'
      ? 'border-amber-500/50'
      : order.status === 'PREPARING'
      ? 'border-sky-500/50'
      : 'border-emerald-500/50';

  const elapsedSinceConfirmed = formatElapsedClock(
    order.confirmedAt ?? order.createdAt
  );

  return (
    <div
      className={`rounded-2xl border-2 bg-[#14181F] p-4 shadow-lg ${borderAccent}`}
    >
      {/* Top Identifiers: Large Order # and Large Table # */}
      <div className="flex items-start justify-between gap-3 border-b border-[#232A35] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xl font-bold tracking-tight text-white">
              ORDER #{order.orderNumber}
            </span>
            {order.isDemo && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                DEMO
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <span>
              Confirmed {formatTimeShort(order.confirmedAt ?? order.createdAt)}
            </span>
          </div>
        </div>

        <div className="text-right">
          <div className="rounded-xl bg-white px-3 py-1.5 font-mono text-lg font-extrabold tracking-tight text-slate-950">
            {order.tableNumber}
          </div>
          <div className="mt-1.5 inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-400">
            <Clock className="h-3.5 w-3.5" />
            {elapsedSinceConfirmed}
          </div>
        </div>
      </div>

      {/* Ordered Items */}
      <div className="mt-3.5 space-y-2.5">
        {order.items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl bg-[#1A202B] px-3.5 py-2.5"
          >
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-lg font-extrabold text-amber-400">
                {item.quantity}×
              </span>
              <span className="text-base font-semibold text-white">
                {item.itemName}
              </span>
            </div>
            {item.customizations.length > 0 && (
              <p className="mt-0.5 pl-7 text-xs font-medium text-sky-300">
                {item.customizations.map((c) => c.optionLabel).join(' • ')}
              </p>
            )}
            {item.addOns.length > 0 && (
              <p className="mt-0.5 pl-7 text-xs text-emerald-300">
                +{item.addOns.map((a) => a.label).join(', ')}
              </p>
            )}
            {item.specialInstructions && (
              <p className="mt-1 pl-7 text-xs italic text-amber-200">
                “{item.specialInstructions}”
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Order-level Special Instructions */}
      {order.specialInstructions && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs font-medium text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-bold uppercase tracking-wider text-amber-400">
              Special Instruction:
            </span>{' '}
            {order.specialInstructions}
          </div>
        </div>
      )}

      {/* Large High-Contrast Action Button */}
      <div className="mt-4 pt-1">
        {order.status === 'CONFIRMED' && (
          <button
            onClick={() => onTransition(order.id, 'PREPARING')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 transition hover:bg-amber-400 active:scale-[0.99]"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Preparing
          </button>
        )}

        {order.status === 'PREPARING' && (
          <button
            onClick={() => onTransition(order.id, 'READY')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 transition hover:bg-sky-400 active:scale-[0.99]"
          >
            <Bell className="h-4 w-4" />
            Mark as Ready
          </button>
        )}

        {order.status === 'READY' && (
          <button
            onClick={() => onTransition(order.id, 'COMPLETED')}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 transition hover:bg-emerald-400 active:scale-[0.99]"
          >
            <Flame className="h-4 w-4" />
            Mark as Completed
          </button>
        )}
      </div>
    </div>
  );
}
