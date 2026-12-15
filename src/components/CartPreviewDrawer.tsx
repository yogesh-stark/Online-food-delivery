import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types/menu';
import {
  computeCartSummary,
  FREE_DELIVERY_THRESHOLD_INR,
  MIN_ORDER_INR,
} from '../utils/menuLogic';

interface CartPreviewDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  shopIsOpen: boolean;
  shopStatusLabel: string;
  onClose: () => void;
  onBrowseMenu?: () => void;
  onProceedToCheckout: () => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onRemove: (itemId: string) => void;
  onClearCart: () => void;
}

export function CartPreviewDrawer({
  isOpen,
  cart,
  shopIsOpen,
  shopStatusLabel,
  onClose,
  onBrowseMenu,
  onProceedToCheckout,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
}: CartPreviewDrawerProps) {
  if (!isOpen) {
    return null;
  }

  const summary = computeCartSummary(cart);
  const canProceed = summary.meetsMinimumOrder && shopIsOpen;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B192C]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#0B192C]/10 flex items-center justify-between">
          <div>
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-bold text-[#0B192C]"
            >
              Your Order Cart
            </h2>
            <p className="text-xs text-[#0B192C]/65 tabular-nums">
              {summary.itemCount} {summary.itemCount === 1 ? 'item' : 'items'} ·
              Nanban Atho Kadai
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order cart"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#0B192C]/70 hover:bg-[#FAF8F5] hover:text-[#0B192C] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cart Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-[#FAF8F5] border border-[#0B192C]/10 flex items-center justify-center mb-4">
                <ShoppingBag
                  className="w-6 h-6 text-[#E85D04]"
                  aria-hidden="true"
                />
              </div>
              <p className="font-display text-base font-bold text-[#0B192C]">
                Your cart is empty
              </p>
              <p className="text-sm text-[#0B192C]/65 mt-1 max-w-xs">
                Add freshly tossed Atho, Mohinga, Bejjiyo, or Banana Stem Soup
                from our menu to get started.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseMenu?.();
                }}
                className="mt-5 px-4 py-2 rounded-lg bg-[#E85D04] text-white text-sm font-semibold hover:bg-[#D94E00] transition-colors cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
              {cart.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 pb-4 border-b border-[#0B192C]/8"
                >
                  <div className="min-w-0">
                    <p className="font-tamil text-sm font-bold text-[#0B192C]">
                      {item.tamilName}
                    </p>
                    <p className="text-xs font-medium text-[#0B192C]/75">
                      {item.englishName} ·{' '}
                      <span className="tabular-nums">₹{item.priceInr}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.englishName} from cart`}
                      className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline mt-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="inline-flex items-center rounded-lg border border-[#0B192C]/15 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onDecrement(item.id)}
                        aria-label={`Decrease quantity of ${item.englishName}`}
                        className="w-8 h-8 inline-flex items-center justify-center text-[#0B192C] hover:bg-[#FAF8F5] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center text-xs font-bold text-[#0B192C] tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrement(item.id)}
                        aria-label={`Increase quantity of ${item.englishName}`}
                        className="w-8 h-8 inline-flex items-center justify-center text-[#0B192C] hover:bg-[#FAF8F5] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-[#0B192C] tabular-nums">
                      ₹{item.priceInr * quantity}
                    </p>
                  </div>
                </div>
              ))}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-medium text-[#0B192C]/60 hover:text-red-700 transition-colors cursor-pointer"
                >
                  Clear Cart
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer Totals & Eligibility */}
        {cart.length > 0 && (
          <div className="p-6 bg-[#FAF8F5] border-t border-[#0B192C]/10 space-y-3">
            {!shopIsOpen && (
              <p className="text-xs font-medium text-red-900 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {shopStatusLabel}: New orders are accepted during active shop hours.
              </p>
            )}

            {/* Threshold Guidance */}
            {!summary.meetsMinimumOrder ? (
              <p className="text-xs font-medium text-amber-900 bg-amber-100/80 border border-amber-300 rounded-lg px-3 py-2 tabular-nums">
                Add ₹{summary.amountToMinimumInr} more to reach the ₹
                {MIN_ORDER_INR} minimum order requirement.
              </p>
            ) : !summary.qualifiesFreeDelivery ? (
              <p className="text-xs font-medium text-[#0B192C] bg-white border border-[#0B192C]/12 rounded-lg px-3 py-2 tabular-nums">
                Add ₹{summary.amountToFreeDeliveryInr} more for FREE delivery
                (orders ₹{FREE_DELIVERY_THRESHOLD_INR}+).
              </p>
            ) : (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                Your order qualifies for FREE delivery within 5 km of
                Tiruvottiyur.
              </p>
            )}

            <div className="flex items-center justify-between text-base font-bold text-[#0B192C]">
              <span>Food Subtotal</span>
              <span className="tabular-nums">₹{summary.subtotalInr}</span>
            </div>

            <button
              type="button"
              disabled={!canProceed}
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors ${
                canProceed
                  ? 'bg-[#E85D04] hover:bg-[#D94E00] text-white cursor-pointer'
                  : 'bg-[#0B192C]/15 text-[#0B192C]/45 cursor-not-allowed'
              }`}
            >
              {!shopIsOpen
                ? shopStatusLabel
                : summary.meetsMinimumOrder
                  ? 'Proceed to Checkout'
                  : `Minimum Order ₹${MIN_ORDER_INR} Required`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
