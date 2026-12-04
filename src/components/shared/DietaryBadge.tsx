import type { DietaryType } from '../../types/cafeverse';

export function DietaryBadge({ type }: { type: DietaryType }) {
  const isNonVeg = type === 'non_veg';
  const color = isNonVeg ? '#B91C1C' : '#15803D';
  const label = type === 'vegan' ? 'Vegan' : isNonVeg ? 'Non-Veg' : 'Veg';

  return (
    <span
      className="inline-flex items-center gap-1.5"
      title={label}
      aria-label={label}
    >
      <span
        className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border"
        style={{ borderColor: color }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
      </span>
      {type === 'vegan' && (
        <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-700">
          Vegan
        </span>
      )}
    </span>
  );
}
