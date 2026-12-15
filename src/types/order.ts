import type { Timestamp } from 'firebase/firestore';
import type { OrderStatus, PaymentStatus } from '../utils/checkoutLogic';

export const TIRUVOTTIYUR_ORIGIN = {
  lat: 13.1643,
  lng: 80.3001,
  label: 'Nanban Atho Kadai · Tiruvottiyur, Chennai 600019',
};

export interface CustomerProfile {
  uid: string;
  fullName: string;
  phone: string;
  email: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SavedAddress {
  id: string;
  uid: string;
  label: string;
  fullAddress: string;
  landmark: string;
  lat: number;
  lng: number;
  isDefault: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderItemSnapshot {
  id: string;
  tamilName: string;
  englishName: string;
  priceInr: number;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryLandmark: string;
  deliveryLat: number;
  deliveryLng: number;
  distanceKm: number;
  roundedDistanceKm: number;
  items: OrderItemSnapshot[];
  subtotalInr: number;
  deliveryFeeInr: number;
  discountInr: number;
  totalInr: number;
  specialInstructions: string;
  paymentMethod: 'upi_qr';
  paymentStatus: PaymentStatus;
  upiTransactionId: string;
  paymentPhone: string;
  orderStatus: OrderStatus;
  rejectionReason: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RiderTrackingRecord {
  orderId: string;
  driverName: string;
  driverPhone: string;
  lat: number;
  lng: number;
  note: string;
  updatedAt?: Timestamp;
}
