export type FoodCategory =
  | 'All'
  | 'Atho'
  | 'Egg Items'
  | 'Chicken'
  | 'Prawn'
  | 'Soups'
  | 'Veg Items'
  | 'Special Items'
  | 'Other Items';

export type DietaryType = 'veg' | 'egg' | 'non-veg';

export interface MenuItem {
  id: string;
  tamilName: string;
  englishName: string;
  priceInr: number;
  category: Exclude<FoodCategory, 'All'>;
  dietary: DietaryType;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
  isBestSeller?: boolean;
  isPopular?: boolean;
  featuredOnHome?: boolean;
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

export interface CustomerReview {
  id: string;
  customerName: string;
  neighborhood: string;
  orderedDish: string;
  rating: number;
  comment: string;
}

export interface BusinessInfo {
  englishName: string;
  tamilName: string;
  businessType: string;
  phone: string;
  addressLine: string;
  cityStatePin: string;
  openingHourLabel: string;
  closingHourLabel: string;
  deliveryRadiusKm: number;
  minOrderInr: number;
  freeDeliveryThresholdInr: number;
  discountThresholdInr: number;
}
