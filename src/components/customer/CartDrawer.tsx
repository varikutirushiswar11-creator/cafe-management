import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatINR } from '../../lib/format';
import type { CafeTable, CartItem } from '../../types/cafeverse';
import { FoodImage } from '../shared/FoodImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  table: CafeTable;
  taxRate: number;
  items: CartItem[];
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onSubmitOrder: (payload: {
    customerName?: string;
    specialInstructions?: string;
  }) => Promise<void>;
}

export function CartDrawer({
  open,
  onClose,
  table,
  taxRate,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onSubmitOrder,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPriceWithExtras * item.quantity,
    0
  );
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;

  const handlePlaceOrder = async () => {
    if (submitting || items.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmitOrder({
        customerName: customerName.trim() || undefined,
        specialInstructions: specialInstructions.trim() || undefined,
      });
      setConfirmStep(false);
      setCustomerName('');
      setSpecialInstructions('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#1F1713]/50 backdrop-blur-xs"
        />

        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 320 }}
          className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#FAF7F2] text-[#1F1713] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#E6DDD0] px-5 py-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold">Your Order</h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#7B5D43]">
                <MapPin className="h-3.5 w-3.5 text-[#B87333]" />
                {table.displayName} • {table.zone}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close cart"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DDD0] bg-white text-[#1F1713] transition hover:bg-[#F2ECE3]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EFE7DB] text-[#8C6239]">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-serif text-2xl font-medium">
                Your tray is empty
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-[#5C4D44]">
                Explore our single-origin coffees, flaky pastries, and kitchen
                specials to start your table order.
              </p>
              <button
                onClick={onClose}
                className="mt-6 rounded-xl bg-[#1F1713] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition hover:bg-[#332721]"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="flex gap-3.5 rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9] p-3.5 shadow-2xs"
                  >
                    <FoodImage
                      src={item.menuItem.imageUrl}
                      alt={item.menuItem.name}
                      className="h-18 w-18 shrink-0 rounded-xl"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-[#1F1713]">
                            {item.menuItem.name}
                          </h4>
                          {item.selectedCustomizations.length > 0 && (
                            <p className="mt-0.5 text-xs text-[#7B5D43]">
                              {item.selectedCustomizations
                                .map((c) => c.optionLabel)
                                .join(' • ')}
                            </p>
                          )}
                          {item.selectedAddOns.length > 0 && (
                            <p className="text-xs text-[#8C6239]">
                              +{item.selectedAddOns.map((a) => a.label).join(', ')}
                            </p>
                          )}
                          {item.specialInstructions && (
                            <p className="mt-1 text-[11px] italic text-[#5C4D44]">
                              “{item.specialInstructions}”
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => onRemoveItem(item.cartItemId)}
                          aria-label={`Remove ${item.menuItem.name}`}
                          className="text-[#A39386] transition hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border border-[#E6DDD0] bg-[#FAF7F2]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, -1)}
                            className="flex h-7 w-7 items-center justify-center text-[#1F1713] hover:bg-[#EFE7DB]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, 1)}
                            className="flex h-7 w-7 items-center justify-center text-[#1F1713] hover:bg-[#EFE7DB]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#1F1713]">
                          {formatINR(item.unitPriceWithExtras * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Guest Details */}
                <div className="space-y-3 rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9] p-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                      Your Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="So our barista can greet you"
                      className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1F1713] placeholder-[#A39386] focus:border-[#B87333] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                      Order Note for Café
                    </label>
                    <textarea
                      rows={2}
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder="Allergies, cutlery, or serving preference..."
                      className="mt-1.5 w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-2 text-sm text-[#1F1713] placeholder-[#A39386] focus:border-[#B87333] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Footer Totals & Confirmation */}
              <div className="border-t border-[#E6DDD0] bg-[#FFFDF9] px-5 py-4 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#5C4D44]">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#5C4D44]">
                    <span>GST ({Math.round(taxRate * 100)}%)</span>
                    <span>{formatINR(tax)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E6DDD0] pt-2 text-base font-semibold text-[#1F1713]">
                    <span>Total</span>
                    <span>{formatINR(total)}</span>
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {error}
                  </div>
                )}

                {!confirmStep ? (
                  <button
                    type="button"
                    onClick={() => setConfirmStep(true)}
                    className="flex w-full items-center justify-between rounded-xl bg-[#1F1713] px-5 py-3.5 text-sm font-medium text-[#FAF7F2] shadow-sm transition hover:bg-[#332721]"
                  >
                    <span>Proceed to Confirm ({table.displayName})</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="space-y-2.5 rounded-2xl border border-[#B87333]/40 bg-[#F7EFE4] p-3.5">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B87333]" />
                      <div>
                        <p className="text-sm font-semibold text-[#1F1713]">
                          You’re ordering for {table.displayName}
                        </p>
                        <p className="text-xs text-[#5C4D44]">
                          Your order will be sent directly to The Velvet Cup for
                          confirmation.
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => setConfirmStep(false)}
                        className="rounded-xl border border-[#D8CBB8] bg-white px-4 py-2.5 text-xs font-medium text-[#5C4D44] transition hover:bg-[#FAF7F2]"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handlePlaceOrder}
                        className="flex-1 rounded-xl bg-[#B87333] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#9E6028] disabled:opacity-50"
                      >
                        {submitting ? 'Sending Order...' : 'Confirm & Send Order'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
