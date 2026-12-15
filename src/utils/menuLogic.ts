import type {
  CartItem,
  DietaryType,
  FoodCategory,
  MenuItem,
} from '../types/menu';

export const MIN_ORDER_INR = 200;
export const FREE_DELIVERY_THRESHOLD_INR = 500;
export const FLAT_DISCOUNT_THRESHOLD_INR = 900;
export const MAX_DELIVERY_RADIUS_KM = 5;

export const DELIVERY_SLABS_INR: Record<number, number> = {
  1: 25,
  2: 40,
  3: 60,
  4: 80,
  5: 100,
};

export type MenuSortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'name-asc';

export type DietaryFilter = 'all' | DietaryType;

export interface MenuQueryOptions {
  category?: FoodCategory;
  searchQuery?: string;
  dietary?: DietaryFilter;
  availableOnly?: boolean;
  sortBy?: MenuSortOption;
}

/**
 * Filters menu items by category and bilingual (Tamil / English / description) search query.
 */
export function filterMenuItems(
  items: MenuItem[],
  category: FoodCategory,
  searchQuery: string
): MenuItem[] {
  return queryMenuItems(items, { category, searchQuery });
}

/**
 * Filters and sorts menu items by category, bilingual search, dietary preference, availability, and sort order.
 */
export function queryMenuItems(
  items: MenuItem[],
  options: MenuQueryOptions = {}
): MenuItem[] {
  const {
    category = 'All',
    searchQuery = '',
    dietary = 'all',
    availableOnly = false,
    sortBy = 'featured',
  } = options;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (category !== 'All' && item.category !== category) {
      return false;
    }
    if (dietary !== 'all' && item.dietary !== dietary) {
      return false;
    }
    if (availableOnly && !item.isAvailable) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.englishName.toLowerCase().includes(normalizedQuery) ||
      item.tamilName.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      item.description.toLowerCase().includes(normalizedQuery)
    );
  });

  if (sortBy === 'featured') {
    return [...filtered].sort((a, b) => {
      const scoreA = (a.isBestSeller ? 2 : 0) + (a.isPopular ? 1 : 0);
      const scoreB = (b.isBestSeller ? 2 : 0) + (b.isPopular ? 1 : 0);
      return scoreB - scoreA;
    });
  }

  if (sortBy === 'price-asc') {
    return [...filtered].sort((a, b) => a.priceInr - b.priceInr);
  }

  if (sortBy === 'price-desc') {
    return [...filtered].sort((a, b) => b.priceInr - a.priceInr);
  }

  return [...filtered].sort((a, b) =>
    a.englishName.localeCompare(b.englishName)
  );
}

/**
 * Computes item counts per food category.
 */
export function getCategoryCounts(
  items: MenuItem[],
  categories: FoodCategory[]
): Record<FoodCategory, number> {
  const counts = {} as Record<FoodCategory, number>;
  for (const cat of categories) {
    counts[cat] =
      cat === 'All'
        ? items.length
        : items.filter((item) => item.category === cat).length;
  }
  return counts;
}

/**
 * Computes delivery fee from road distance in km.
 * Rounds intermediate distances up to the next km slab; rejects > 5 km.
 */
export function calculateDeliveryFee(
  distanceKm: number,
  subtotalInr: number
): { deliverable: boolean; feeInr: number; roundedKm: number; reason?: string } {
  if (distanceKm <= 0) {
    return {
      deliverable: true,
      feeInr: subtotalInr >= FREE_DELIVERY_THRESHOLD_INR ? 0 : 25,
      roundedKm: 1,
    };
  }
  if (distanceKm > MAX_DELIVERY_RADIUS_KM) {
    return {
      deliverable: false,
      feeInr: 0,
      roundedKm: Math.ceil(distanceKm),
      reason: 'Sorry! We currently deliver only within 5 km of Nanban Atho Kadai.',
    };
  }
  if (subtotalInr >= FREE_DELIVERY_THRESHOLD_INR) {
    return { deliverable: true, feeInr: 0, roundedKm: Math.ceil(distanceKm) };
  }
  const roundedKm = Math.max(1, Math.ceil(distanceKm));
  return {
    deliverable: true,
    feeInr: DELIVERY_SLABS_INR[roundedKm] ?? 100,
    roundedKm,
  };
}

export interface CartSummary {
  itemCount: number;
  subtotalInr: number;
  meetsMinimumOrder: boolean;
  amountToMinimumInr: number;
  qualifiesFreeDelivery: boolean;
  amountToFreeDeliveryInr: number;
  qualifiesFlatDiscount: boolean;
}

export function computeCartSummary(cart: CartItem[]): CartSummary {
  const itemCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotalInr = cart.reduce(
    (sum, entry) => sum + entry.item.priceInr * entry.quantity,
    0
  );

  return {
    itemCount,
    subtotalInr,
    meetsMinimumOrder: subtotalInr >= MIN_ORDER_INR,
    amountToMinimumInr: Math.max(0, MIN_ORDER_INR - subtotalInr),
    qualifiesFreeDelivery: subtotalInr >= FREE_DELIVERY_THRESHOLD_INR,
    amountToFreeDeliveryInr: Math.max(0, FREE_DELIVERY_THRESHOLD_INR - subtotalInr),
    qualifiesFlatDiscount: subtotalInr > FLAT_DISCOUNT_THRESHOLD_INR,
  };
}
