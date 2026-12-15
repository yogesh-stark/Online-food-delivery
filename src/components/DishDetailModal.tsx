import { useState } from 'react';
import { Minus, Plus, Utensils, X } from 'lucide-react';
import type { MenuItem } from '../types/menu';
import { DietaryMark } from './MenuCard';

interface DishDetailModalProps {
  dish: MenuItem | null;
  quantity: number;
  onClose: () => void;
  onAdd: (item: MenuItem) => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
}

export function DishDetailModal({
  dish,
  quantity,
  onClose,
  onAdd,
  onIncrement,
  onDecrement,
}: DishDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!dish) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B192C]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl overflow-hidden shadow-2xl border border-[#0B192C]/10">
        {/* Dish Image Header */}
        <div className="relative aspect-[4/3] w-full bg-[#F3EFE9]">
          {!imgFailed ? (
            <img
              src={dish.imageUrl}
              alt={`${dish.englishName} (${dish.tamilName})`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F3EFE9] to-[#E9E2D8]">
              <Utensils
                className="w-10 h-10 text-[#E85D04]/70 mb-2"
                aria-hidden="true"
              />
              <span className="font-tamil text-base font-semibold text-[#0B192C]">
                {dish.tamilName}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 text-[#0B192C] hover:bg-white shadow-md inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Dish Body */}
        <div className="p-6 space-y-4">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#0B192C]/65">
            <DietaryMark dietary={dish.dietary} />
            <span aria-hidden="true">·</span>
            <span>{dish.category}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                dish.isAvailable
                  ? 'font-semibold text-emerald-800'
                  : 'font-semibold text-red-700'
              }
            >
              {dish.isAvailable ? 'Available Now' : 'Sold Out'}
            </span>
          </div>

          <div>
            <h2
              id="dish-modal-title"
              className="font-tamil text-2xl font-bold text-[#0B192C]"
            >
              {dish.tamilName}
            </h2>
            <p className="font-display text-base font-semibold text-[#0B192C]/80 mt-0.5">
              {dish.englishName}
            </p>
          </div>

          <p className="text-sm text-[#0B192C]/75 leading-relaxed">
            {dish.description}
          </p>

          <div className="pt-4 border-t border-[#0B192C]/10 flex items-center justify-between gap-4">
            <div>
              <span className="text-xs text-[#0B192C]/60 block">Price</span>
              <span className="font-display text-2xl font-bold text-[#0B192C] tabular-nums">
                ₹{dish.priceInr}
              </span>
            </div>

            {!dish.isAvailable ? (
              <button
                type="button"
                disabled
                className="px-5 py-2.5 rounded-xl bg-[#0B192C]/10 text-[#0B192C]/45 text-sm font-semibold cursor-not-allowed"
              >
                Currently Sold Out
              </button>
            ) : quantity === 0 ? (
              <button
                type="button"
                onClick={() => onAdd(dish)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add to Cart</span>
              </button>
            ) : (
              <div className="inline-flex items-center rounded-xl border border-[#E85D04] bg-[#E85D04]/5 overflow-hidden">
                <button
                  type="button"
                  onClick={() => onDecrement(dish.id)}
                  aria-label={`Decrease quantity of ${dish.englishName}`}
                  className="w-10 h-10 inline-flex items-center justify-center text-[#E85D04] hover:bg-[#E85D04]/15 transition-colors cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-[#0B192C] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onIncrement(dish.id)}
                  aria-label={`Increase quantity of ${dish.englishName}`}
                  className="w-10 h-10 inline-flex items-center justify-center text-[#E85D04] hover:bg-[#E85D04]/15 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
