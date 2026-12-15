import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type { MenuItem } from '../types/menu';
import type {
  CustomerProfile,
  OrderItemSnapshot,
  OrderRecord,
  RiderTrackingRecord,
  SavedAddress,
} from '../types/order';
import {
  DEFAULT_SHOP_CONFIG,
  type OrderStatus,
  type PaymentStatus,
  type ShopConfigData,
} from '../utils/checkoutLogic';

export async function checkIsAdminUser(
  uid: string,
  email?: string | null,
  emailVerified?: boolean
): Promise<boolean> {
  if (email === ADMIN_EMAIL && emailVerified === true) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeMenuItems(
  onData: (items: MenuItem[]) => void
): Unsubscribe {
  const path = 'menuItems';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData([]);
        return;
      }
      const list = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          tamilName: String(d.tamilName || ''),
          englishName: String(d.englishName || ''),
          priceInr: Number(d.priceInr || 0),
          category: d.category,
          dietary: d.dietary,
          description: String(d.description || ''),
          imageUrl: String(d.imageUrl || ''),
          isAvailable: Boolean(d.isAvailable),
          isPopular: Boolean(d.isPopular),
          isBestSeller: Boolean(d.isBestSeller),
          featuredOnHome: Boolean(d.featuredOnHome),
        } as MenuItem;
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeShopConfig(
  onData: (config: ShopConfigData) => void
): Unsubscribe {
  const path = 'shopConfig/main';
  return onSnapshot(
    doc(db, 'shopConfig', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SHOP_CONFIG);
        return;
      }
      const d = snap.data();
      onData({
        manualClosedOverride: Boolean(d.manualClosedOverride),
        openingTime: String(d.openingTime || DEFAULT_SHOP_CONFIG.openingTime),
        closingTime: String(d.closingTime || DEFAULT_SHOP_CONFIG.closingTime),
        minOrderInr: Number(d.minOrderInr ?? DEFAULT_SHOP_CONFIG.minOrderInr),
        freeDeliveryThresholdInr: Number(
          d.freeDeliveryThresholdInr ??
            DEFAULT_SHOP_CONFIG.freeDeliveryThresholdInr
        ),
        flatDiscountThresholdInr: Number(
          d.flatDiscountThresholdInr ??
            DEFAULT_SHOP_CONFIG.flatDiscountThresholdInr
        ),
        flatDiscountAmountInr: Number(
          d.flatDiscountAmountInr ?? DEFAULT_SHOP_CONFIG.flatDiscountAmountInr
        ),
        flatDiscountActive:
          d.flatDiscountActive === undefined
            ? DEFAULT_SHOP_CONFIG.flatDiscountActive
            : Boolean(d.flatDiscountActive),
        offerBannerText: String(
          d.offerBannerText ?? DEFAULT_SHOP_CONFIG.offerBannerText
        ),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function ensureCustomerProfile(
  uid: string,
  defaults: { fullName: string; phone: string; email: string }
): Promise<CustomerProfile> {
  const path = `customers/${uid}`;
  const ref = doc(db, 'customers', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as CustomerProfile;
    }
    const payload = {
      uid,
      fullName: (defaults.fullName || 'Nanban Customer').slice(0, 100),
      phone: (defaults.phone || '').slice(0, 20),
      email: (defaults.email || '').slice(0, 150),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const created = await getDoc(ref);
    return created.data() as CustomerProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCustomerProfile(
  uid: string,
  updates: { fullName: string; phone: string; email: string }
): Promise<void> {
  const path = `customers/${uid}`;
  try {
    await updateDoc(doc(db, 'customers', uid), {
      fullName: updates.fullName.trim().slice(0, 100),
      phone: updates.phone.trim().slice(0, 20),
      email: updates.email.trim().slice(0, 150),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCustomerAddresses(
  uid: string
): Promise<SavedAddress[]> {
  const path = `customers/${uid}/addresses`;
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedAddress);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCustomerAddress(
  uid: string,
  address: Omit<SavedAddress, 'uid' | 'createdAt' | 'updatedAt'> & {
    isNew?: boolean;
  }
): Promise<void> {
  const addressId = address.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const path = `customers/${uid}/addresses/${addressId}`;
  try {
    await ensureCustomerProfile(uid, {
      fullName: 'Nanban Customer',
      phone: '',
      email: '',
    });
    const ref = doc(db, 'customers', uid, 'addresses', addressId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        label: address.label.trim().slice(0, 40),
        fullAddress: address.fullAddress.trim().slice(0, 350),
        landmark: address.landmark.trim().slice(0, 150),
        lat: Number(address.lat),
        lng: Number(address.lng),
        isDefault: Boolean(address.isDefault),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: addressId,
        uid,
        label: address.label.trim().slice(0, 40),
        fullAddress: address.fullAddress.trim().slice(0, 350),
        landmark: address.landmark.trim().slice(0, 150),
        lat: Number(address.lat),
        lng: Number(address.lng),
        isDefault: Boolean(address.isDefault),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCustomerAddress(
  uid: string,
  addressId: string
): Promise<void> {
  const path = `customers/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'customers', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createPendingOrder(
  orderId: string,
  data: {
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
    upiTransactionId: string;
    paymentPhone: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderNumber: data.orderNumber.slice(0, 32),
      customerId: data.customerId,
      customerName: data.customerName.trim().slice(0, 100),
      customerPhone: data.customerPhone.trim().slice(0, 20),
      deliveryAddress: data.deliveryAddress.trim().slice(0, 350),
      deliveryLandmark: data.deliveryLandmark.trim().slice(0, 150),
      deliveryLat: Number(data.deliveryLat),
      deliveryLng: Number(data.deliveryLng),
      distanceKm: Number(data.distanceKm),
      roundedDistanceKm: Number(data.roundedDistanceKm),
      items: data.items.slice(0, 30),
      subtotalInr: Number(data.subtotalInr),
      deliveryFeeInr: Number(data.deliveryFeeInr),
      discountInr: Number(data.discountInr),
      totalInr: Number(data.totalInr),
      specialInstructions: data.specialInstructions.trim().slice(0, 300),
      paymentMethod: 'upi_qr',
      paymentStatus: 'pending',
      upiTransactionId: data.upiTransactionId.trim().slice(0, 40),
      paymentPhone: data.paymentPhone.trim().slice(0, 20),
      orderStatus: 'Order placed',
      rejectionReason: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeCustomerOrders(
  uid: string,
  onData: (orders: OrderRecord[]) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(
    collection(db, path),
    where('customerId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeOrderById(
  orderId: string,
  onData: (order: OrderRecord | null) => void
): Unsubscribe {
  const path = `orders/${orderId}`;
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({
        id: snap.id,
        ...(snap.data() as Omit<OrderRecord, 'id'>),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeRiderTracking(
  orderId: string,
  onData: (tracking: RiderTrackingRecord | null) => void
): Unsubscribe {
  const path = `riderTracking/${orderId}`;
  return onSnapshot(
    doc(db, 'riderTracking', orderId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as RiderTrackingRecord) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

// --- Admin Operations ---

export async function updateShopConfig(config: ShopConfigData): Promise<void> {
  const path = 'shopConfig/main';
  try {
    await setDoc(doc(db, 'shopConfig', 'main'), {
      manualClosedOverride: Boolean(config.manualClosedOverride),
      openingTime: config.openingTime.slice(0, 5),
      closingTime: config.closingTime.slice(0, 5),
      minOrderInr: Number(config.minOrderInr),
      freeDeliveryThresholdInr: Number(config.freeDeliveryThresholdInr),
      flatDiscountThresholdInr: Number(config.flatDiscountThresholdInr),
      flatDiscountAmountInr: Number(config.flatDiscountAmountInr),
      flatDiscountActive: Boolean(config.flatDiscountActive),
      offerBannerText: config.offerBannerText.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialMenuToFirestore(
  items: MenuItem[]
): Promise<void> {
  const path = 'menuItems';
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      batch.set(doc(db, 'menuItems', item.id), {
        id: item.id,
        tamilName: item.tamilName.slice(0, 120),
        englishName: item.englishName.slice(0, 120),
        priceInr: Number(item.priceInr),
        category: item.category,
        dietary: item.dietary,
        description: item.description.slice(0, 600),
        imageUrl: item.imageUrl.slice(0, 500),
        isAvailable: Boolean(item.isAvailable),
        isPopular: Boolean(item.isPopular),
        isBestSeller: Boolean(item.isBestSeller),
        featuredOnHome: Boolean(item.featuredOnHome),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertMenuItem(item: MenuItem): Promise<void> {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  const path = `menuItems/${safeId}`;
  try {
    await setDoc(doc(db, 'menuItems', safeId), {
      id: safeId,
      tamilName: item.tamilName.trim().slice(0, 120),
      englishName: item.englishName.trim().slice(0, 120),
      priceInr: Number(item.priceInr),
      category: item.category,
      dietary: item.dietary,
      description: item.description.trim().slice(0, 600),
      imageUrl: item.imageUrl.trim().slice(0, 500),
      isAvailable: Boolean(item.isAvailable),
      isPopular: Boolean(item.isPopular),
      isBestSeller: Boolean(item.isBestSeller),
      featuredOnHome: Boolean(item.featuredOnHome),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMenuItemDoc(itemId: string): Promise<void> {
  const path = `menuItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'menuItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeAllOrdersAdmin(
  onData: (orders: OrderRecord[]) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderRecord, 'id'>),
        }))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function adminUpdateOrderStatus(
  orderId: string,
  payload: {
    orderStatus: OrderStatus;
    paymentStatus: PaymentStatus;
    rejectionReason?: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: payload.orderStatus,
      paymentStatus: payload.paymentStatus,
      rejectionReason: (payload.rejectionReason || '').trim().slice(0, 250),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateRiderTracking(
  orderId: string,
  payload: {
    driverName: string;
    driverPhone: string;
    lat: number;
    lng: number;
    note: string;
  }
): Promise<void> {
  const path = `riderTracking/${orderId}`;
  try {
    await setDoc(doc(db, 'riderTracking', orderId), {
      orderId,
      driverName: payload.driverName.trim().slice(0, 80),
      driverPhone: payload.driverPhone.trim().slice(0, 20),
      lat: Number(payload.lat),
      lng: Number(payload.lng),
      note: payload.note.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
