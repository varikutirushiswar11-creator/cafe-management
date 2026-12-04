import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  DietaryType,
  MenuCategory,
  MenuItem,
} from '../../types/cafeverse';

interface MenuEditorModalProps {
  open: boolean;
  editingItem: MenuItem | null;
  categories: MenuCategory[];
  onClose: () => void;
  onSave: (
    data: Omit<MenuItem, 'id' | 'cafeId' | 'sortOrder'>,
    existingId?: string
  ) => Promise<void>;
}

export function MenuEditorModal({
  open,
  editingItem,
  categories,
  onClose,
  onSave,
}: MenuEditorModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('250');
  const [categoryId, setCategoryId] = useState('');
  const [preparationTime, setPreparationTime] = useState('6');
  const [dietaryType, setDietaryType] = useState<DietaryType>('veg');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSeasonal, setIsSeasonal] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(editingItem.name);
      setDescription(editingItem.description);
      setPrice(String(editingItem.price));
      setCategoryId(editingItem.categoryId);
      setPreparationTime(String(editingItem.preparationTime));
      setDietaryType(editingItem.dietaryType);
      setImageUrl(editingItem.imageUrl);
      setIsAvailable(editingItem.isAvailable);
      setIsBestSeller(editingItem.isBestSeller);
      setIsFeatured(editingItem.isFeatured);
      setIsSeasonal(editingItem.isSeasonal);
    } else {
      setName('');
      setDescription('');
      setPrice('280');
      setCategoryId(categories[0]?.id ?? '');
      setPreparationTime('6');
      setDietaryType('veg');
      setImageUrl(
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80'
      );
      setIsAvailable(true);
      setIsBestSeller(false);
      setIsFeatured(false);
      setIsSeasonal(false);
    }
  }, [open, editingItem, categories]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !categoryId) return;
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          description: description.trim(),
          price: Math.max(0, Number(price) || 0),
          categoryId,
          preparationTime: Math.max(1, Number(preparationTime) || 5),
          dietaryType,
          imageUrl: imageUrl.trim(),
          isAvailable,
          isBestSeller,
          isFeatured,
          isSeasonal,
          customizations: editingItem?.customizations ?? [],
          addOns: editingItem?.addOns ?? [],
        },
        editingItem?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">
            {editingItem ? `Edit ${editingItem.name}` : 'Add New Dish'}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Dish Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Hazelnut Cortado"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tasting notes and ingredients..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Price (INR)
              </label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Prep Time (mins)
              </label>
              <input
                type="number"
                required
                min="1"
                value={preparationTime}
                onChange={(e) => setPreparationTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Dietary
              </label>
              <select
                value={dietaryType}
                onChange={(e) => setDietaryType(e.target.value as DietaryType)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="veg">Veg</option>
                <option value="vegan">Vegan</option>
                <option value="non_veg">Non-Veg</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Image URL
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              Available to Order
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
              />
              Best Seller
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured Pick
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
              <input
                type="checkbox"
                checked={isSeasonal}
                onChange={(e) => setIsSeasonal(e.target.checked)}
              />
              Seasonal Special
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Dish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
