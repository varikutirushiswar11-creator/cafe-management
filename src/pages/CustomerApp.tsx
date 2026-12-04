import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Coffee,
  MapPin,
  Plus,
  QrCode,
  Radio,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { CartDrawer } from '../components/customer/CartDrawer';
import { OrderTrackingView } from '../components/customer/OrderTrackingView';
import { ProductDetailSheet } from '../components/customer/ProductDetailSheet';
import { DietaryBadge } from '../components/shared/DietaryBadge';
import { FoodImage } from '../components/shared/FoodImage';
import { useCafeData } from '../hooks/useCafeData';
import { backend } from '../lib/backend';
import { formatINR } from '../lib/format';
import type { CafeTable, CartItem, DietaryType, MenuItem } from '../types/cafeverse';

const ACTIVE_ORDER_STORAGE_KEY = 'cafeverse_customer_active_order_v1';

export function CustomerApp() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tableParam = searchParams.get('table');

  const { cafe, tables, categories, menuItems, orders, loading } = useCafeData();

  const [identifyingTable, setIdentifyingTable] = useState(true);
  const [verifiedTable, setVerifiedTable] = useState<CafeTable | null>(null);
  const [tableError, setTableError] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<string>('all');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | DietaryType>('all');
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [activeOrderId, setActiveOrderId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [viewMode, setViewMode] = useState<'menu' | 'tracking'>('menu');

  // Identify & validate table from QR URL (?table=T08)
  useEffect(() => {
    let cancelled = false;
    async function identify() {
      if (!tableParam) {
        setVerifiedTable(null);
        setTableError(null);
        setIdentifyingTable(false);
        return;
      }
      setIdentifyingTable(true);
      setTableError(null);
      // Brief intentional identification state so QR verification feels deliberate
      const [resolved] = await Promise.all([
        backend.resolveTableByNumber(tableParam),
        new Promise((r) => setTimeout(r, 450)),
      ]);
      if (cancelled) return;
      if (!resolved) {
        setVerifiedTable(null);
        setTableError(
          `Table "${tableParam}" is not active or could not be verified.`
        );
      } else {
        setVerifiedTable(resolved);
      }
      setIdentifyingTable(false);
    }
    void identify();
    return () => {
      cancelled = true;
    };
  }, [tableParam, tables]);

  const activeOrder = useMemo(() => {
    if (!activeOrderId) return null;
    return orders.find((o) => o.id === activeOrderId) ?? null;
  }, [orders, activeOrderId]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory =
        activeCategoryId === 'all' || item.categoryId === activeCategoryId;
      const matchesDietary =
        dietaryFilter === 'all' ||
        (dietaryFilter === 'veg'
          ? item.dietaryType === 'veg' || item.dietaryType === 'vegan'
          : item.dietaryType === dietaryFilter);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCategory && matchesDietary && matchesSearch;
    });
  }, [menuItems, activeCategoryId, dietaryFilter, searchQuery]);

  const featuredItems = useMemo(
    () => menuItems.filter((m) => (m.isFeatured || m.isBestSeller) && m.isAvailable),
    [menuItems]
  );

  const seasonalItems = useMemo(
    () => menuItems.filter((m) => m.isSeasonal && m.isAvailable),
    [menuItems]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.unitPriceWithExtras * item.quantity,
    0
  );

  const handleAddToCart = (cartItem: CartItem) => {
    setCart((prev) => [...prev, cartItem]);
  };

  const handleQuickAdd = (item: MenuItem) => {
    if (!item.isAvailable) return;
    if (item.customizations.length > 0 || item.addOns.length > 0) {
      setSelectedProduct(item);
      return;
    }
    handleAddToCart({
      cartItemId: `${item.id}-${Date.now()}`,
      menuItem: item,
      quantity: 1,
      selectedCustomizations: [],
      selectedAddOns: [],
      specialInstructions: '',
      unitPriceWithExtras: item.price,
    });
  };

  const handleUpdateQuantity = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartItemId === cartItemId
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((c) => c.cartItemId !== cartItemId));
  };

  const handleSubmitOrder = async (payload: {
    customerName?: string;
    specialInstructions?: string;
  }) => {
    if (!cafe || !verifiedTable || cart.length === 0) return;

    const subtotal = cart.reduce(
      (sum, item) => sum + item.unitPriceWithExtras * item.quantity,
      0
    );
    const tax = Math.round(subtotal * cafe.taxRate * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;
    const estimatedPrepTime = Math.max(
      ...cart.map((c) => c.menuItem.preparationTime),
      6
    );

    const created = await backend.createOrder({
      cafeId: cafe.id,
      tableId: verifiedTable.id,
      tableNumber: verifiedTable.tableNumber,
      customerName: payload.customerName,
      specialInstructions: payload.specialInstructions,
      items: cart.map((c) => ({
        menuItemId: c.menuItem.id,
        itemName: c.menuItem.name,
        quantity: c.quantity,
        unitPrice: c.unitPriceWithExtras,
        customizations: c.selectedCustomizations,
        addOns: c.selectedAddOns,
        specialInstructions: c.specialInstructions || undefined,
        lineTotal: c.unitPriceWithExtras * c.quantity,
      })),
      subtotal,
      tax,
      total,
      estimatedPrepTime,
    });

    setCart([]);
    setCartOpen(false);
    setActiveOrderId(created.id);
    localStorage.setItem(ACTIVE_ORDER_STORAGE_KEY, created.id);
    setViewMode('tracking');
  };

  // 1. Loading / QR Identifying State
  if (loading || identifyingTable) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-6 text-center text-[#1F1713]">
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ repeat: Infinity, duration: 1.8 }}
          className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1F1713] text-[#FAF7F2] shadow-lg"
        >
          <Coffee className="h-7 w-7 text-[#D49A5A]" />
        </motion.div>
        <h2 className="mt-5 font-serif text-2xl font-semibold">
          {tableParam
            ? `Identifying ${tableParam.toUpperCase()}...`
            : 'Preparing The Velvet Cup...'}
        </h2>
        <p className="mt-1.5 text-sm text-[#7B5D43]">
          Connecting to your table’s live ordering session
        </p>
      </div>
    );
  }

  // 2. Missing or Invalid Table QR Screen
  if (!verifiedTable) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-5 py-12 text-[#1F1713]">
        <div className="w-full max-w-md rounded-3xl border border-[#E6DDD0] bg-[#FFFDF9] p-7 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2ECE3] text-[#B87333]">
            <QrCode className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-semibold">
            {cafe?.name ?? 'The Velvet Cup'}
          </h1>
          <p className="mt-2 text-sm text-[#5C4D44]">
            {tableError ??
              'Scan the QR code on your café table to begin ordering directly from your phone.'}
          </p>

          <div className="mt-6 border-t border-[#EFE7DB] pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8C6239]">
              Demo Quick-Scan a Table
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {tables
                .filter((t) => t.isActive)
                .slice(0, 6)
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setShowWelcome(true);
                      setSearchParams({ table: t.tableNumber });
                    }}
                    className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-[#1F1713] transition hover:border-[#B87333] hover:bg-[#F5EDE2]"
                  >
                    {t.displayName}
                  </button>
                ))}
            </div>
            <Link
              to="/"
              className="mt-5 inline-block text-xs font-medium text-[#8C6239] underline underline-offset-4"
            >
              Back to Caféverse Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Welcome Screen after QR Identification
  if (showWelcome) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#1F1713] px-6 text-center text-[#FAF7F2]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url(${cafe?.heroImageUrl ?? ''})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1F1713] via-[#1F1713]/70 to-[#1F1713]/60" />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 max-w-md"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D49A5A]/40 bg-[#FAF7F2]/10 px-4 py-1.5 text-xs font-medium tracking-wider text-[#E8C396] backdrop-blur-md">
            <MapPin className="h-3.5 w-3.5" />
            {verifiedTable.displayName} • {verifiedTable.zone}
          </span>

          <h1 className="mt-6 font-serif text-5xl font-semibold leading-tight tracking-tight">
            Welcome to {cafe?.name ?? 'The Velvet Cup'}
          </h1>
          <p className="mt-3 text-lg font-medium text-[#E8C396]">
            You’re seated at {verifiedTable.displayName}
          </p>
          <p className="mt-2 text-sm text-[#D6C7B8]">
            Discover something delicious. Order at your own pace—we’ll bring
            everything fresh to your table.
          </p>

          <button
            onClick={() => setShowWelcome(false)}
            className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-[#FAF7F2] px-8 py-4 text-sm font-semibold text-[#1F1713] shadow-xl transition hover:bg-[#EFE7DB]"
          >
            <span>Explore Menu</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {activeOrder && activeOrder.tableId === verifiedTable.id && (
            <div className="mt-5">
              <button
                onClick={() => {
                  setShowWelcome(false);
                  setViewMode('tracking');
                }}
                className="text-xs font-medium text-[#E8C396] underline underline-offset-4 hover:text-white"
              >
                Track Active Order #{activeOrder.orderNumber}
              </button>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1713]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6DDD0] bg-[#FAF7F2]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1F1713] text-[#D49A5A]"
              title="Caféverse Portal"
            >
              <Coffee className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-serif text-xl font-semibold leading-none sm:text-2xl">
                {cafe?.name}
              </h1>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-[#7B5D43]">
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  Open
                </span>
                <span>•</span>
                <span>{cafe?.openingHours}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Locked Table Badge */}
            <div
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CBB8] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#1F1713] shadow-2xs"
              title="Table locked to your QR session"
            >
              <MapPin className="h-3.5 w-3.5 text-[#B87333]" />
              <span>{verifiedTable.displayName}</span>
            </div>

            <button
              onClick={() => setCartOpen(true)}
              className="relative flex h-9 items-center gap-2 rounded-full bg-[#1F1713] px-3.5 text-xs font-medium text-[#FAF7F2] transition hover:bg-[#332721]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tray</span>
              {cartCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B87333] px-1.5 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {viewMode === 'tracking' && activeOrder ? (
        <OrderTrackingView
          order={activeOrder}
          onBackToMenu={() => setViewMode('menu')}
        />
      ) : (
        <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6">
          {/* Editorial Hero Banner */}
          <section className="relative overflow-hidden rounded-3xl bg-[#1F1713] text-[#FAF7F2] shadow-sm">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-45"
              style={{ backgroundImage: `url(${cafe?.heroImageUrl ?? ''})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1F1713]/95 via-[#1F1713]/75 to-transparent" />
            <div className="relative z-10 max-w-xl px-6 py-9 sm:px-10 sm:py-12">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B87333]/25 px-3 py-1 text-[11px] font-medium tracking-wider text-[#E8C396] backdrop-blur-xs">
                <Sparkles className="h-3 w-3" /> {cafe?.tagline}
              </span>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                Crafted slowly, served warm to {verifiedTable.displayName}.
              </h2>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[#D6C7B8]">
                <MapPin className="h-3.5 w-3.5 text-[#D49A5A]" />
                {cafe?.location}
              </p>
            </div>
          </section>

          {/* Search & Category Navigation */}
          <section className="mt-6 space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#8C6239]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search espresso, matcha, croissants, truffle..."
                className="w-full rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9] py-3 pr-4 pl-11 text-sm text-[#1F1713] placeholder-[#A39386] shadow-2xs focus:border-[#B87333] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Dietary' },
                  { id: 'veg', label: 'Veg' },
                  { id: 'non_veg', label: 'Non-Veg' },
                  { id: 'vegan', label: 'Vegan' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setDietaryFilter(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    dietaryFilter === opt.id
                      ? 'bg-[#B87333] text-white shadow-2xs'
                      : 'border border-[#E6DDD0] bg-[#FFFDF9] text-[#5C4D44] hover:border-[#CBBBA6]'
                  }`}
                >
                  {opt.id !== 'all' && (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        opt.id === 'non_veg' ? 'bg-red-600' : 'bg-emerald-600'
                      }`}
                    />
                  )}
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setActiveCategoryId('all')}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                  activeCategoryId === 'all'
                    ? 'bg-[#1F1713] text-[#FAF7F2]'
                    : 'border border-[#E6DDD0] bg-[#FFFDF9] text-[#5C4D44] hover:border-[#CBBBA6]'
                }`}
              >
                All Offerings
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategoryId(cat.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                    activeCategoryId === cat.id
                      ? 'bg-[#1F1713] text-[#FAF7F2]'
                      : 'border border-[#E6DDD0] bg-[#FFFDF9] text-[#5C4D44] hover:border-[#CBBBA6]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </section>

          {/* Featured / Best Sellers Strip (only when All & no search) */}
          {activeCategoryId === 'all' && !searchQuery && featuredItems.length > 0 && (
            <section className="mt-8">
              <div className="flex items-baseline justify-between">
                <h3 className="font-serif text-2xl font-semibold text-[#1F1713]">
                  Barista’s Signature Picks
                </h3>
                <span className="text-xs font-medium text-[#8C6239]">
                  Most loved at The Velvet Cup
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedProduct(item)}
                    className="group cursor-pointer overflow-hidden rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9] shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative h-44 overflow-hidden">
                      <FoodImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 rounded-full bg-[#1F1713]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E8C396] backdrop-blur-xs">
                        {item.isBestSeller ? 'Best Seller' : 'Featured'}
                      </span>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <DietaryBadge type={item.dietaryType} />
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#7B5D43]">
                          <Clock className="h-3 w-3" /> {item.preparationTime}m
                        </span>
                      </div>
                      <h4 className="mt-1.5 font-serif text-xl font-semibold text-[#1F1713]">
                        {item.name}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5C4D44]">
                        {item.description}
                      </p>
                      <div className="mt-3.5 flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#1F1713]">
                          {formatINR(item.price)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickAdd(item);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE3] px-3 py-1.5 text-xs font-semibold text-[#1F1713] transition hover:bg-[#1F1713] hover:text-[#FAF7F2]"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Seasonal Specials Banner */}
          {activeCategoryId === 'all' && !searchQuery && seasonalItems.length > 0 && (
            <section className="mt-8 rounded-2xl border border-[#E2D4C0] bg-gradient-to-r from-[#F5EDE2] to-[#FAF7F2] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#B87333]">
                    Seasonal Tasting
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-[#1F1713]">
                    Limited-Batch Creations
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {seasonalItems.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedProduct(s)}
                      className="rounded-full border border-[#D8CBB8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1F1713] transition hover:border-[#B87333]"
                    >
                      {s.name} • {formatINR(s.price)}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Full Menu Grid */}
          <section className="mt-8">
            <div className="flex items-baseline justify-between">
              <h3 className="font-serif text-2xl font-semibold text-[#1F1713]">
                {activeCategoryId === 'all'
                  ? 'Full Menu'
                  : categories.find((c) => c.id === activeCategoryId)?.name}
              </h3>
              <span className="text-xs text-[#7B5D43]">
                {filteredItems.length} items
              </span>
            </div>

            {filteredItems.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9] p-10 text-center">
                <p className="font-serif text-xl text-[#1F1713]">
                  No dishes match “{searchQuery}”
                </p>
                <p className="mt-1 text-xs text-[#7B5D43]">
                  Try clearing your search or switching categories.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => item.isAvailable && setSelectedProduct(item)}
                    className={`flex gap-4 rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9] p-3.5 shadow-2xs transition ${
                      item.isAvailable
                        ? 'cursor-pointer hover:border-[#CBBBA6] hover:shadow-sm'
                        : 'opacity-65'
                    }`}
                  >
                    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl">
                      <FoodImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full"
                      />
                      {!item.isAvailable && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#1F1713]/65 text-[11px] font-semibold uppercase tracking-wider text-white">
                          Sold Out
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <DietaryBadge type={item.dietaryType} />
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#7B5D43]">
                            <Clock className="h-3 w-3" /> {item.preparationTime} min
                          </span>
                        </div>
                        <h4 className="mt-1 font-serif text-lg font-semibold leading-snug text-[#1F1713]">
                          {item.name}
                        </h4>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#5C4D44]">
                          {item.description}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#1F1713]">
                          {formatINR(item.price)}
                        </span>
                        <button
                          type="button"
                          disabled={!item.isAvailable}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickAdd(item);
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#1F1713] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] transition hover:bg-[#332721] disabled:cursor-not-allowed disabled:bg-[#C0B2A3]"
                        >
                          {item.isAvailable ? (
                            <>
                              <Plus className="h-3.5 w-3.5" /> Add
                            </>
                          ) : (
                            'Unavailable'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      {/* Floating Bottom Action Bars */}
      <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto flex max-w-xl flex-col gap-2.5 sm:right-6 sm:left-6">
        {activeOrder && viewMode === 'menu' && (
          <button
            onClick={() => setViewMode('tracking')}
            className="flex w-full items-center justify-between rounded-2xl border border-[#B87333]/40 bg-[#FFFDF9] px-4 py-3 text-left shadow-lg transition hover:bg-[#F7EFE4]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B87333]/15 text-[#B87333]">
                <Radio className="h-4 w-4 animate-pulse" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#1F1713]">
                  Order #{activeOrder.orderNumber} •{' '}
                  {activeOrder.status.replace(/_/g, ' ')}
                </p>
                <p className="text-[11px] text-[#7B5D43]">
                  Tap to view live kitchen progress
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#B87333]" />
          </button>
        )}

        {cartCount > 0 && viewMode === 'menu' && (
          <button
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[#1F1713] px-5 py-3.5 text-[#FAF7F2] shadow-xl transition hover:bg-[#332721]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#B87333] text-xs font-bold text-white">
                {cartCount}
              </span>
              <span className="text-sm font-medium">
                View Tray • {verifiedTable.displayName}
              </span>
            </div>
            <span className="text-sm font-semibold">
              {formatINR(cartSubtotal)}
            </span>
          </button>
        )}
      </div>

      {/* Product Detail Sheet */}
      <ProductDetailSheet
        item={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart & Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        table={verifiedTable}
        taxRate={cafe?.taxRate ?? 0.05}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onSubmitOrder={handleSubmitOrder}
      />
    </div>
  );
}
