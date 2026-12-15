import type { CartItem } from '../types/menu';
import {
  calculateDeliveryFee,
  FLAT_DISCOUNT_THRESHOLD_INR,
  FREE_DELIVERY_THRESHOLD_INR,
  MIN_ORDER_INR,
} from './menuLogic';

export type OrderStatus =
  | 'Order placed'
  | 'Payment confirmed'
  | 'Order accepted'
  | 'Food preparation started'
  | 'Food ready'
  | 'Out for delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface ShopConfigData {
  manualClosedOverride: boolean;
  openingTime: string; // HH:mm
  closingTime: string; // HH:mm
  minOrderInr: number;
  freeDeliveryThresholdInr: number;
  flatDiscountThresholdInr: number;
  flatDiscountAmountInr: number;
  flatDiscountActive: boolean;
  offerBannerText: string;
}

export const DEFAULT_SHOP_CONFIG: ShopConfigData = {
  manualClosedOverride: false,
  openingTime: '07:00',
  closingTime: '22:00',
  minOrderInr: MIN_ORDER_INR,
  freeDeliveryThresholdInr: FREE_DELIVERY_THRESHOLD_INR,
  flatDiscountThresholdInr: FLAT_DISCOUNT_THRESHOLD_INR,
  flatDiscountAmountInr: 100,
  flatDiscountActive: true,
  offerBannerText:
    'Free delivery within 5 km on orders ₹500+ · Flat ₹100 off on orders above ₹900',
};

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'Order placed',
  'Payment confirmed',
  'Order accepted',
  'Food preparation started',
  'Food ready',
  'Out for delivery',
  'Delivered',
];

export const ORDER_NEXT_STATUS_MAP: Record<OrderStatus, OrderStatus | null> = {
  'Order placed': 'Payment confirmed',
  'Payment confirmed': 'Order accepted',
  'Order accepted': 'Food preparation started',
  'Food preparation started': 'Food ready',
  'Food ready': 'Out for delivery',
  'Out for delivery': 'Delivered',
  Delivered: null,
  Cancelled: null,
};

export interface CheckoutBreakdown {
  subtotalInr: number;
  deliveryFeeInr: number;
  discountInr: number;
  totalInr: number;
  roundedDistanceKm: number;
  deliverable: boolean;
  rejectionReason?: string;
  meetsMinimumOrder: boolean;
  amountToMinimumInr: number;
  qualifiesFreeDelivery: boolean;
  qualifiesFlatDiscount: boolean;
}

/**
 * Computes full server/client checkout totals using live shop config rules.
 */
export function computeCheckoutBreakdown(
  cart: CartItem[],
  distanceKm: number | null,
  config: ShopConfigData = DEFAULT_SHOP_CONFIG
): CheckoutBreakdown {
  const subtotalInr = cart.reduce(
    (sum, entry) => sum + Math.round(entry.item.priceInr) * entry.quantity,
    0
  );

  const minOrder = config.minOrderInr || MIN_ORDER_INR;
  const freeThreshold =
    config.freeDeliveryThresholdInr || FREE_DELIVERY_THRESHOLD_INR;
  const discountThreshold =
    config.flatDiscountThresholdInr || FLAT_DISCOUNT_THRESHOLD_INR;

  const meetsMinimumOrder = subtotalInr >= minOrder;
  const amountToMinimumInr = Math.max(0, minOrder - subtotalInr);
  const qualifiesFreeDelivery = subtotalInr >= freeThreshold;
  const qualifiesFlatDiscount =
    config.flatDiscountActive &&
    config.flatDiscountAmountInr > 0 &&
    subtotalInr > discountThreshold;

  const discountInr = qualifiesFlatDiscount
    ? Math.min(subtotalInr, Math.round(config.flatDiscountAmountInr))
    : 0;

  if (distanceKm === null || Number.isNaN(distanceKm)) {
    return {
      subtotalInr,
      deliveryFeeInr: 0,
      discountInr,
      totalInr: Math.max(0, subtotalInr - discountInr),
      roundedDistanceKm: 0,
      deliverable: false,
      meetsMinimumOrder,
      amountToMinimumInr,
      qualifiesFreeDelivery,
      qualifiesFlatDiscount,
    };
  }

  const deliveryCalc = calculateDeliveryFee(distanceKm, subtotalInr);
  const effectiveDeliveryFee = qualifiesFreeDelivery ? 0 : deliveryCalc.feeInr;

  return {
    subtotalInr,
    deliveryFeeInr: deliveryCalc.deliverable ? effectiveDeliveryFee : 0,
    discountInr,
    totalInr: Math.max(
      0,
      subtotalInr +
        (deliveryCalc.deliverable ? effectiveDeliveryFee : 0) -
        discountInr
    ),
    roundedDistanceKm: deliveryCalc.roundedKm,
    deliverable: deliveryCalc.deliverable,
    rejectionReason: deliveryCalc.reason,
    meetsMinimumOrder,
    amountToMinimumInr,
    qualifiesFreeDelivery,
    qualifiesFlatDiscount,
  };
}

/**
 * Validates allowed order status progression for admin controls.
 */
export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  if (current === 'Delivered' || current === 'Cancelled') {
    return false;
  }
  if (next === 'Cancelled') {
    return true;
  }
  const currentIdx = ORDER_TIMELINE_STEPS.indexOf(current);
  const nextIdx = ORDER_TIMELINE_STEPS.indexOf(next);
  return currentIdx >= 0 && nextIdx > currentIdx;
}

export const UPI_TRANSACTION_ID_REGEX = /^[a-zA-Z0-9_-]{6,40}$/;

/**
 * Validates UPI Transaction ID / UTR reference submitted at checkout
 * matching the exact Firestore security rules & blueprint pattern.
 */
export function isValidUpiTransactionId(reference: string): boolean {
  return UPI_TRANSACTION_ID_REGEX.test(reference.trim());
}

/**
 * Generates a readable Nanban Atho Kadai order number (e.g. NAK-482910).
 */
export function generateOrderNumber(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `NAK-${num}`;
}
