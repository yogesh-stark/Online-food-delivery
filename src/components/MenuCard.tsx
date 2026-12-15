import { useState } from 'react';
import { Minus, Plus, Utensils } from 'lucide-react';
import type { DietaryType, MenuItem } from '../types/menu';

interface MenuCardProps {
  item: MenuItem;
  quantity: number;
  onAdd: (item: MenuItem) => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onSelectDish?: (item: MenuItem) => void;
}

export function DietaryMark({ dietary }: { dietary: DietaryType }) {
  const isVeg = dietary === 'veg';
  const colorClass = isVeg
    ? 'border-emerald-700 text-emerald-700'
    : 'border-amber-700 text-amber-800';
  const dotClass = isVeg ? 'bg-emerald-700' : 'bg-amber-700';
  const label =
    dietary === 'veg' ? 'Veg' : dietary === 'egg' ? 'Egg' : 'Non-Veg';

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B192C]/75">
      <span
        className={`w-3.5 h-3.5 border-[1.5px] ${colorClass} rounded-[3px] inline-flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
      </span>
      <span>{label}</span>
    </span>
  );
}

export function MenuCard({
  item,
  quantity,
  onAdd,
  onIncrement,
  onDecrement,
  onSelectDish,
}: MenuCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const imageContent = !imgFailed ? (
    <img
      src={item.imageUrl}
      alt={`${item.englishName} (${item.tamilName})`}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`w-full h-full object-cover transition-transform duration-300 ${
        item.isAvailable ? 'hover:scale-[1.03]' : 'grayscale opacity-70'
      }`}
    />
  ) : (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#F3EFE9] to-[#E9E2D8]">
      <Utensils
        className="w-8 h-8 text-[#E85D04]/70 mb-2"
        aria-hidden="true"
      />
      <span className="font-tamil text-sm font-semibold text-[#0B192C]">
        {item.tamilName}
      </span>
    </div>
  );

  return (
    <article className="bg-white rounded-2xl border border-[#0B192C]/10 overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md">
      {/* 4:3 Food Photography Slot */}
      <div className="relative aspect-[4/3] w-full bg-[#F3EFE9] overflow-hidden">
        {onSelectDish ? (
          <button
            type="button"
            onClick={() => onSelectDish(item)}
            aria-label={`View details for ${item.englishName}`}
            className="w-full h-full block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D04]"
          >
            {imageContent}
          </button>
        ) : (
          imageContent
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-2">
          {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#0B192C]/65">
            <DietaryMark dietary={item.dietary} />
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
            {item.isBestSeller && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#E85D04]">Best Seller</span>
              </>
            )}
            {!item.isBestSeller && item.isPopular && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#0B192C]">Popular</span>
              </>
            )}
          </div>

          {/* Bilingual Title */}
          <div>
            {onSelectDish ? (
              <button
                type="button"
                onClick={() => onSelectDish(item)}
                className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D04] rounded"
              >
                <h3 className="font-tamil text-lg font-bold text-[#0B192C] leading-snug group-hover:text-[#E85D04] transition-colors">
                  {item.tamilName}
                </h3>
                <p className="font-display text-sm font-semibold text-[#0B192C]/80 mt-0.5">
                  {item.englishName}
                </p>
              </button>
            ) : (
              <>
                <h3 className="font-tamil text-lg font-bold text-[#0B192C] leading-snug">
                  {item.tamilName}
                </h3>
                <p className="font-display text-sm font-semibold text-[#0B192C]/80 mt-0.5">
                  {item.englishName}
                </p>
              </>
            )}
          </div>

          <p className="text-sm text-[#0B192C]/70 leading-relaxed line-clamp-2">
            {item.description}
          </p>
        </div>

        {/* Price + Availability + Action Footer */}
        <div className="pt-3 border-t border-[#0B192C]/8 flex items-center justify-between gap-3">
          <div>
            <span className="font-display text-lg font-bold text-[#0B192C] tabular-nums">
              ₹{item.priceInr}
            </span>
            <p
              className={`text-xs font-medium mt-0.5 ${
                item.isAvailable ? 'text-emerald-800' : 'text-red-700'
              }`}
            >
              {item.isAvailable ? 'Available' : 'Sold Out'}
            </p>
          </div>

          {!item.isAvailable ? (
            <button
              type="button"
              disabled
              className="px-4 py-2 rounded-lg bg-[#0B192C]/8 text-[#0B192C]/45 text-sm font-semibold cursor-not-allowed whitespace-nowrap shrink-0"
            >
              Sold Out
            </button>
          ) : quantity === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(item)}
              aria-label={`Add ${item.englishName} to cart`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B192C]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          ) : (
            <div className="inline-flex items-center rounded-lg border border-[#E85D04] bg-[#E85D04]/5 overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => onDecrement(item.id)}
                aria-label={`Decrease quantity of ${item.englishName}`}
                className="w-9 h-9 inline-flex items-center justify-center text-[#E85D04] hover:bg-[#E85D04]/15 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                className="w-8 text-center text-sm font-bold text-[#0B192C] tabular-nums"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onIncrement(item.id)}
                aria-label={`Increase quantity of ${item.englishName}`}
                className="w-9 h-9 inline-flex items-center justify-center text-[#E85D04] hover:bg-[#E85D04]/15 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
