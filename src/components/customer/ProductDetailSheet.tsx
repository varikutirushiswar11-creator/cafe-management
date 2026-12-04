import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Minus, Plus, Sparkles, X } from 'lucide-react';
import { formatINR } from '../../lib/format';
import type {
  AddOnOption,
  CartItem,
  MenuItem,
  SelectedCustomization,
} from '../../types/cafeverse';
import { DietaryBadge } from '../shared/DietaryBadge';
import { FoodImage } from '../shared/FoodImage';

interface ProductDetailSheetProps {
  item: MenuItem | null;
  onClose: () => void;
  onAddToCart: (cartItem: CartItem) => void;
}

export function ProductDetailSheet({
  item,
  onClose,
  onAddToCart,
}: ProductDetailSheetProps) {
  const [quantity, setQuantity] = useState(1);
  const [selectedCustomizations, setSelectedCustomizations] = useState<
    Record<string, SelectedCustomization>
  >({});
  const [selectedAddOns, setSelectedAddOns] = useState<AddOnOption[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState('');

  useEffect(() => {
    if (!item) return;
    setQuantity(1);
    setSelectedAddOns([]);
    setSpecialInstructions('');
    const defaults: Record<string, SelectedCustomization> = {};
    for (const group of item.customizations) {
      if (group.options.length > 0) {
        defaults[group.id] = {
          groupName: group.name,
          optionLabel: group.options[0].label,
          priceDelta: group.options[0].priceDelta,
        };
      }
    }
    setSelectedCustomizations(defaults);
  }, [item]);

  if (!item) return null;

  const customDelta = Object.values(selectedCustomizations).reduce(
    (sum, c) => sum + c.priceDelta,
    0
  );
  const addOnsDelta = selectedAddOns.reduce((sum, a) => sum + a.price, 0);
  const unitPriceWithExtras = item.price + customDelta + addOnsDelta;
  const totalPrice = unitPriceWithExtras * quantity;

  const toggleAddOn = (addon: AddOnOption) => {
    setSelectedAddOns((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const handleConfirm = () => {
    if (!item.isAvailable) return;
    onAddToCart({
      cartItemId: `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      menuItem: item,
      quantity,
      selectedCustomizations: Object.values(selectedCustomizations),
      selectedAddOns,
      specialInstructions: specialInstructions.trim(),
      unitPriceWithExtras,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#1F1713]/50 backdrop-blur-xs"
        />

        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#FAF7F2] text-[#1F1713] shadow-2xl sm:rounded-3xl"
        >
          {/* Image Header */}
          <div className="relative h-60 w-full shrink-0 overflow-hidden sm:h-64">
            <FoodImage
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1F1713]/60 via-transparent to-transparent" />
            <button
              onClick={onClose}
              aria-label="Close product details"
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF7F2]/90 text-[#1F1713] shadow-md backdrop-blur-sm transition hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
              <div className="flex items-center gap-2">
                {item.isBestSeller && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#B87333] px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-white">
                    <Sparkles className="h-3 w-3" /> Best Seller
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-sm">
                  <Clock className="h-3 w-3" /> {item.preparationTime} min
                </span>
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <DietaryBadge type={item.dietaryType} />
                <span className="text-lg font-semibold text-[#1F1713]">
                  {formatINR(item.price)}
                </span>
              </div>
              <h2 className="mt-1.5 font-serif text-3xl font-semibold tracking-tight text-[#1F1713]">
                {item.name}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5C4D44]">
                {item.description}
              </p>
            </div>

            {/* Customizations */}
            {item.customizations.map((group) => (
              <div key={group.id} className="space-y-2.5 border-t border-[#E6DDD0] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                    {group.name}
                  </h3>
                  {group.required && (
                    <span className="rounded-full bg-[#EFE7DB] px-2 py-0.5 text-[10px] font-medium text-[#7B5D43]">
                      Required
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.options.map((opt) => {
                    const active =
                      selectedCustomizations[group.id]?.optionLabel === opt.label;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSelectedCustomizations((prev) => ({
                            ...prev,
                            [group.id]: {
                              groupName: group.name,
                              optionLabel: opt.label,
                              priceDelta: opt.priceDelta,
                            },
                          }))
                        }
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                          active
                            ? 'border-[#B87333] bg-[#F5EDE2] font-medium text-[#1F1713]'
                            : 'border-[#E6DDD0] bg-white/70 text-[#5C4D44] hover:border-[#CBBBA6]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {opt.priceDelta > 0 && (
                          <span className="text-xs text-[#8C6239]">
                            +{formatINR(opt.priceDelta)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Add-ons */}
            {item.addOns.length > 0 && (
              <div className="space-y-2.5 border-t border-[#E6DDD0] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                  Optional Add-ons
                </h3>
                <div className="space-y-2">
                  {item.addOns.map((addon) => {
                    const checked = selectedAddOns.some((a) => a.id === addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddOn(addon)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                          checked
                            ? 'border-[#B87333] bg-[#F5EDE2] font-medium text-[#1F1713]'
                            : 'border-[#E6DDD0] bg-white/70 text-[#5C4D44] hover:border-[#CBBBA6]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                              checked
                                ? 'border-[#B87333] bg-[#B87333] text-white'
                                : 'border-[#CBBBA6] bg-white'
                            }`}
                          >
                            {checked ? '✓' : ''}
                          </span>
                          {addon.label}
                        </span>
                        <span className="text-xs font-medium text-[#8C6239]">
                          +{formatINR(addon.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Special Instructions */}
            <div className="space-y-2 border-t border-[#E6DDD0] pt-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C4D44]">
                Special Instructions
              </label>
              <textarea
                rows={2}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="E.g. Extra hot, less ice, allergy notes..."
                className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3.5 py-2.5 text-sm text-[#1F1713] placeholder-[#A39386] focus:border-[#B87333] focus:outline-none"
              />
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="border-t border-[#E6DDD0] bg-[#FFFDF9] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-xl border border-[#E2D8CA] bg-[#FAF7F2] p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#1F1713] transition hover:bg-[#EFE7DB]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#1F1713] transition hover:bg-[#EFE7DB]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!item.isAvailable}
                onClick={handleConfirm}
                className="flex flex-1 items-center justify-between rounded-xl bg-[#1F1713] px-5 py-3 text-sm font-medium text-[#FAF7F2] shadow-sm transition hover:bg-[#332721] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>{item.isAvailable ? 'Add to Order' : 'Currently Sold Out'}</span>
                <span className="font-semibold">{formatINR(totalPrice)}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
