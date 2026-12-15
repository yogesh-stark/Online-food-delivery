import { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  LocateFixed,
  Pencil,
  Plus,
  ShieldAlert,
  Store,
  Tag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  INITIAL_MENU_ITEMS,
  MENU_CATEGORIES,
} from '../data/menuData';
import {
  adminUpdateOrderStatus,
  adminUpdateRiderTracking,
  deleteMenuItemDoc,
  seedInitialMenuToFirestore,
  subscribeAllOrdersAdmin,
  updateShopConfig,
  upsertMenuItem,
} from '../services/firestoreService';
import type { DietaryType, FoodCategory, MenuItem } from '../types/menu';
import { TIRUVOTTIYUR_ORIGIN, type OrderRecord } from '../types/order';
import {
  ORDER_NEXT_STATUS_MAP,
  type OrderStatus,
  type ShopConfigData,
} from '../utils/checkoutLogic';

interface AdminDashboardPageProps {
  menuItems: MenuItem[];
  shopConfig: ShopConfigData;
  onOpenAuth: () => void;
}

type AdminTab = 'orders' | 'menu' | 'shop' | 'dispatch';

const PRESET_IMAGES = [
  {
    label: 'Full Bejjiyo Masala (Uploaded)',
    url: '/assets/aistudio/image_c3c2f9d3.png',
  },
  {
    label: 'Norukku Bejjiyo (Uploaded)',
    url: '/assets/aistudio/image_e26dcac4.png',
  },
  {
    label: 'Chicken Atho',
    url: '/src/assets/images/dish_chicken_atho_1797295825563.jpg',
  },
  {
    label: 'Egg Atho',
    url: '/src/assets/images/dish_egg_atho_1797295826182.jpg',
  },
  {
    label: 'Mohinga',
    url: '/src/assets/images/dish_mohinga_1797295826207.jpg',
  },
  {
    label: 'Banana Stem Soup',
    url: '/src/assets/images/dish_banana_stem_soup_1797295827090.jpg',
  },
];

export function AdminDashboardPage({
  menuItems,
  shopConfig,
  onOpenAuth,
}: AdminDashboardPageProps) {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'done'>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Shop Config draft
  const [cfgDraft, setCfgDraft] = useState<ShopConfigData>(shopConfig);
  const [savingCfg, setSavingCfg] = useState(false);

  // Menu CRUD draft
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [dishId, setDishId] = useState('');
  const [dishTamil, setDishTamil] = useState('');
  const [dishEnglish, setDishEnglish] = useState('');
  const [dishPrice, setDishPrice] = useState('90');
  const [dishCategory, setDishCategory] =
    useState<Exclude<FoodCategory, 'All'>>('Atho');
  const [dishDietary, setDishDietary] = useState<DietaryType>('veg');
  const [dishDesc, setDishDesc] = useState('');
  const [dishImage, setDishImage] = useState(PRESET_IMAGES[2].url);
  const [dishAvailable, setDishAvailable] = useState(true);
  const [savingMenu, setSavingMenu] = useState(false);

  // Rider dispatch form
  const [dispatchOrderId, setDispatchOrderId] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverLat, setDriverLat] = useState(String(TIRUVOTTIYUR_ORIGIN.lat));
  const [driverLng, setDriverLng] = useState(String(TIRUVOTTIYUR_ORIGIN.lng));
  const [driverNote, setDriverNote] = useState('Departed from Tiruvottiyur kitchen');
  const [savingDispatch, setSavingDispatch] = useState(false);

  useEffect(() => {
    setCfgDraft(shopConfig);
  }, [shopConfig]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    const unsub = subscribeAllOrdersAdmin((list) => {
      setOrders(list);
      if (!dispatchOrderId && list.length > 0) {
        const active = list.find(
          (o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled'
        );
        if (active) setDispatchOrderId(active.id);
      }
    });
    return unsub;
  }, [user, isAdmin]);

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
    const totalSalesInr = paidOrders.reduce((s, o) => s + o.totalInr, 0);
    const activeCount = orders.filter(
      (o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled'
    ).length;
    const deliveredCount = orders.filter(
      (o) => o.orderStatus === 'Delivered'
    ).length;
    const cancelledCount = orders.filter(
      (o) => o.orderStatus === 'Cancelled'
    ).length;

    const dishTotals: Record<string, number> = {};
    for (const ord of paidOrders) {
      for (const item of ord.items) {
        dishTotals[item.englishName] =
          (dishTotals[item.englishName] || 0) + item.quantity;
      }
    }
    const topDishes = Object.entries(dishTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      totalOrders: orders.length,
      totalSalesInr,
      activeCount,
      deliveredCount,
      cancelledCount,
      topDishes,
    };
  }, [orders]);

  if (!user || !isAdmin) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-8 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#E85D04] flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B192C]">
            Admin Dashboard Access Restricted
          </h1>
          <p className="text-sm text-[#0B192C]/70 mt-2">
            Only authorized Nanban Atho Kadai administrators can manage shop
            hours, food items, pricing, offers, and live orders.
          </p>
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#13294B] cursor-pointer"
            >
              Sign In as Admin
            </button>
          )}
        </div>
      </section>
    );
  }

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'active') {
      return o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled';
    }
    if (statusFilter === 'done') {
      return o.orderStatus === 'Delivered' || o.orderStatus === 'Cancelled';
    }
    return true;
  });

  const handleAdvanceOrder = async (order: OrderRecord) => {
    const next = ORDER_NEXT_STATUS_MAP[order.orderStatus];
    if (!next) return;
    setFeedback(null);
    const nextPaymentStatus =
      next === 'Payment confirmed' || order.paymentStatus === 'paid'
        ? 'paid'
        : order.paymentStatus;
    await adminUpdateOrderStatus(order.id, {
      orderStatus: next,
      paymentStatus: nextPaymentStatus,
    });
    setFeedback(`Order ${order.orderNumber} updated to "${next}".`);
  };

  const handleCancelOrder = async (order: OrderRecord) => {
    const reason = 'Cancelled by kitchen due to item unavailability or closure.';
    setFeedback(null);
    await adminUpdateOrderStatus(order.id, {
      orderStatus: 'Cancelled',
      paymentStatus: order.paymentStatus === 'paid' ? 'refunded' : 'failed',
      rejectionReason: reason,
    });
    setFeedback(`Order ${order.orderNumber} cancelled.`);
  };

  const handleSaveShopConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    setFeedback(null);
    try {
      await updateShopConfig(cfgDraft);
      setFeedback('Shop settings and offer rules updated live.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleLoadDishForEdit = (dish: MenuItem) => {
    setEditingDish(dish);
    setDishId(dish.id);
    setDishTamil(dish.tamilName);
    setDishEnglish(dish.englishName);
    setDishPrice(String(dish.priceInr));
    setDishCategory(dish.category);
    setDishDietary(dish.dietary);
    setDishDesc(dish.description);
    setDishImage(dish.imageUrl);
    setDishAvailable(dish.isAvailable);
  };

  const resetDishForm = () => {
    setEditingDish(null);
    setDishId('');
    setDishTamil('');
    setDishEnglish('');
    setDishPrice('90');
    setDishCategory('Atho');
    setDishDietary('veg');
    setDishDesc('');
    setDishImage(PRESET_IMAGES[2].url);
    setDishAvailable(true);
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const generatedId =
      dishId.trim() ||
      dishEnglish
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    if (!generatedId || !dishTamil.trim() || !dishEnglish.trim()) {
      setFeedback('Please fill Tamil name, English name, and valid ID.');
      return;
    }
    setSavingMenu(true);
    setFeedback(null);
    try {
      await upsertMenuItem({
        id: generatedId,
        tamilName: dishTamil.trim(),
        englishName: dishEnglish.trim(),
        priceInr: Math.max(1, Number(dishPrice) || 90),
        category: dishCategory,
        dietary: dishDietary,
        description:
          dishDesc.trim() || `${dishEnglish.trim()} freshly prepared at Nanban Atho Kadai.`,
        imageUrl: dishImage.trim() || PRESET_IMAGES[2].url,
        isAvailable: dishAvailable,
        isPopular: editingDish?.isPopular,
        isBestSeller: editingDish?.isBestSeller,
        featuredOnHome: editingDish?.featuredOnHome,
      });
      setFeedback(`Saved "${dishEnglish.trim()}" to Firestore menu.`);
      resetDishForm();
    } finally {
      setSavingMenu(false);
    }
  };

  const handleToggleSoldOut = async (dish: MenuItem) => {
    await upsertMenuItem({
      ...dish,
      isAvailable: !dish.isAvailable,
    });
    setFeedback(
      `${dish.englishName} marked ${!dish.isAvailable ? 'Available' : 'Sold Out'}.`
    );
  };

  const handleSeedMenu = async () => {
    setSavingMenu(true);
    setFeedback(null);
    try {
      await seedInitialMenuToFirestore(INITIAL_MENU_ITEMS);
      setFeedback('All 19 Nanban Atho Kadai menu items synced to Firestore.');
    } finally {
      setSavingMenu(false);
    }
  };

  const handleUseRiderGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setDriverLat(pos.coords.latitude.toFixed(6));
      setDriverLng(pos.coords.longitude.toFixed(6));
    });
  };

  const handleSaveDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchOrderId || !driverName.trim() || driverPhone.trim().length < 10) {
      setFeedback('Select an order and enter valid driver name & 10-digit phone.');
      return;
    }
    setSavingDispatch(true);
    setFeedback(null);
    try {
      await adminUpdateRiderTracking(dispatchOrderId, {
        driverName,
        driverPhone,
        lat: Number(driverLat) || TIRUVOTTIYUR_ORIGIN.lat,
        lng: Number(driverLng) || TIRUVOTTIYUR_ORIGIN.lng,
        note: driverNote,
      });
      setFeedback('Real-time delivery rider coordinates updated for customer tracking.');
    } finally {
      setSavingDispatch(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#E85D04]">
            Admin Console · {user.email || user.phoneNumber}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C]">
            Nanban Atho Kadai Operations
          </h1>
        </div>

        <button
          type="button"
          onClick={() =>
            void updateShopConfig({
              ...cfgDraft,
              manualClosedOverride: !cfgDraft.manualClosedOverride,
            })
          }
          className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
            cfgDraft.manualClosedOverride
              ? 'bg-red-50 border-red-300 text-red-900 hover:bg-red-100'
              : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
          }`}
        >
          {cfgDraft.manualClosedOverride
            ? 'Shop Paused (Click to Reopen)'
            : 'Accepting Orders (Click to Pause)'}
        </button>
      </div>

      {/* Business KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#0B192C]/60">Total Sales</p>
          <p className="font-display text-2xl font-bold text-[#0B192C] mt-1 tabular-nums">
            ₹{metrics.totalSalesInr}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#0B192C]/60">Active Orders</p>
          <p className="font-display text-2xl font-bold text-[#E85D04] mt-1 tabular-nums">
            {metrics.activeCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#0B192C]/60">Completed</p>
          <p className="font-display text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {metrics.deliveredCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#0B192C]/60">Cancelled</p>
          <p className="font-display text-2xl font-bold text-[#0B192C]/70 mt-1 tabular-nums">
            {metrics.cancelledCount}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap gap-2 border-b border-[#0B192C]/12 pb-3"
      >
        {(
          [
            { id: 'orders', label: 'Orders & Sales', icon: UtensilsCrossed },
            { id: 'menu', label: 'Menu CRUD', icon: Tag },
            { id: 'shop', label: 'Shop & Offers (>₹900)', icon: Store },
            { id: 'dispatch', label: 'Rider GPS Dispatch', icon: Bike },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0B192C] text-white'
                  : 'bg-white border border-[#0B192C]/15 text-[#0B192C] hover:bg-[#FAF8F5]'
              }`}
            >
              <Icon className="w-4 h-4 text-[#FFB703]" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {(['all', 'active', 'done'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    statusFilter === f
                      ? 'bg-[#E85D04] text-white'
                      : 'bg-white border border-[#0B192C]/15 text-[#0B192C]'
                  }`}
                >
                  {f === 'all'
                    ? 'All Orders'
                    : f === 'active'
                      ? 'Active Queue'
                      : 'Completed / Cancelled'}
                </button>
              ))}
            </div>
            {metrics.topDishes.length > 0 && (
              <p className="text-xs text-[#0B192C]/70">
                Top Ordered:{' '}
                {metrics.topDishes
                  .map(([name, qty]) => `${name} (${qty})`)
                  .join(' · ')}
              </p>
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-10 text-center text-sm text-[#0B192C]/65">
              No orders in this queue yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const nextStatus: OrderStatus | null =
                  ORDER_NEXT_STATUS_MAP[order.orderStatus];
                const isTerminal =
                  order.orderStatus === 'Delivered' ||
                  order.orderStatus === 'Cancelled';

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-display font-bold text-base text-[#0B192C] tabular-nums">
                            {order.orderNumber}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#0B192C]/15 text-[#0B192C]">
                            {order.orderStatus}
                          </span>
                          <span className="text-xs font-semibold text-emerald-800">
                            Payment: {order.paymentStatus}
                          </span>
                        </div>
                        <p className="text-xs text-[#0B192C]/75 mt-1">
                          {order.customerName} · {order.customerPhone} ·{' '}
                          {order.distanceKm} km
                        </p>
                        {order.upiTransactionId && (
                          <p className="text-xs font-semibold text-[#0B192C] mt-0.5 tabular-nums">
                            UPI Ref / UTR: {order.upiTransactionId} (to{' '}
                            {order.paymentPhone || '8825507957'})
                          </p>
                        )}
                        <p className="text-xs text-[#0B192C]/60">
                          {order.deliveryAddress}
                        </p>
                        {order.specialInstructions && (
                          <p className="text-xs text-[#E85D04] font-medium mt-1">
                            Instruction: {order.specialInstructions}
                          </p>
                        )}
                      </div>

                      <div className="text-right">
                        <p className="font-display text-lg font-bold text-[#0B192C] tabular-nums">
                          ₹{order.totalInr}
                        </p>
                        <p className="text-[11px] text-[#0B192C]/55">
                          {order.items
                            .map((i) => `${i.englishName} ×${i.quantity}`)
                            .join(', ')}
                        </p>
                      </div>
                    </div>

                    {!isTerminal && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#0B192C]/8">
                        {nextStatus && (
                          <button
                            type="button"
                            onClick={() => void handleAdvanceOrder(order)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] cursor-pointer"
                          >
                            Move to: {nextStatus}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(order)}
                          className="px-3.5 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                        >
                          Reject / Cancel
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MENU CRUD */}
      {activeTab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveDish}
            className="lg:col-span-5 bg-white rounded-2xl border border-[#0B192C]/10 p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B192C]">
                {editingDish ? `Edit ${editingDish.englishName}` : 'Add New Dish'}
              </h2>
              {editingDish && (
                <button
                  type="button"
                  onClick={resetDishForm}
                  className="text-xs text-[#E85D04] font-semibold cursor-pointer"
                >
                  New Dish Instead
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                  Tamil Name
                </label>
                <input
                  type="text"
                  required
                  value={dishTamil}
                  onChange={(e) => setDishTamil(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm font-tamil"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                  English Name
                </label>
                <input
                  type="text"
                  required
                  value={dishEnglish}
                  onChange={(e) => setDishEnglish(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                  Price (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  required
                  value={dishPrice}
                  onChange={(e) => setDishPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                  Category
                </label>
                <select
                  value={dishCategory}
                  onChange={(e) =>
                    setDishCategory(
                      e.target.value as Exclude<FoodCategory, 'All'>
                    )
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-[#0B192C]/20 text-xs bg-white"
                >
                  {MENU_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                  Dietary
                </label>
                <select
                  value={dishDietary}
                  onChange={(e) =>
                    setDishDietary(e.target.value as DietaryType)
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-[#0B192C]/20 text-xs bg-white"
                >
                  <option value="veg">Veg</option>
                  <option value="egg">Egg</option>
                  <option value="non-veg">Non-Veg</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Dish Image URL (or pick preset)
              </label>
              <select
                value={dishImage}
                onChange={(e) => setDishImage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-xs bg-white mb-2"
              >
                {PRESET_IMAGES.map((img) => (
                  <option key={img.url} value={img.url}>
                    {img.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={dishImage}
                onChange={(e) => setDishImage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={dishDesc}
                onChange={(e) => setDishDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B192C] cursor-pointer">
              <input
                type="checkbox"
                checked={dishAvailable}
                onChange={(e) => setDishAvailable(e.target.checked)}
                className="accent-[#E85D04]"
              />
              <span>Available for ordering</span>
            </label>

            <button
              type="submit"
              disabled={savingMenu}
              className="w-full py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>
                {savingMenu
                  ? 'Saving...'
                  : editingDish
                    ? 'Update Dish'
                    : 'Add Dish'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-[#0B192C]/10 p-4">
              <p className="text-xs text-[#0B192C]/75">
                {menuItems.length} dishes currently active in catalog
              </p>
              <button
                type="button"
                disabled={savingMenu}
                onClick={() => void handleSeedMenu()}
                className="px-3.5 py-2 rounded-lg bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] cursor-pointer"
              >
                Sync Default 19 Dishes to Firestore
              </button>
            </div>

            <div className="space-y-2.5">
              {menuItems.map((dish) => (
                <div
                  key={dish.id}
                  className="bg-white rounded-xl border border-[#0B192C]/10 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={dish.imageUrl}
                      alt={dish.englishName}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-tamil text-sm font-bold text-[#0B192C] truncate">
                        {dish.tamilName}
                      </p>
                      <p className="text-xs text-[#0B192C]/70 tabular-nums">
                        {dish.englishName} · ₹{dish.priceInr} · {dish.category}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleSoldOut(dish)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        dish.isAvailable
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      {dish.isAvailable ? 'Available' : 'Sold Out'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadDishForEdit(dish)}
                      aria-label={`Edit ${dish.englishName}`}
                      className="p-1.5 rounded-lg hover:bg-[#FAF8F5] text-[#0B192C]/70 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteMenuItemDoc(dish.id)}
                      aria-label={`Delete ${dish.englishName}`}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SHOP & OFFERS */}
      {activeTab === 'shop' && (
        <form
          onSubmit={handleSaveShopConfig}
          className="max-w-2xl bg-white rounded-2xl border border-[#0B192C]/10 p-6 space-y-4 shadow-xs"
        >
          <h2 className="font-display text-lg font-bold text-[#0B192C]">
            Shop Hours & Flat Discount (&gt;₹900) Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Opening Time (24h IST)
              </label>
              <input
                type="time"
                value={cfgDraft.openingTime}
                onChange={(e) =>
                  setCfgDraft({ ...cfgDraft, openingTime: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Closing Time (24h IST)
              </label>
              <input
                type="time"
                value={cfgDraft.closingTime}
                onChange={(e) =>
                  setCfgDraft({ ...cfgDraft, closingTime: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Min Order (₹)
              </label>
              <input
                type="number"
                value={cfgDraft.minOrderInr}
                onChange={(e) =>
                  setCfgDraft({
                    ...cfgDraft,
                    minOrderInr: Number(e.target.value) || 200,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Free Delivery Above (₹)
              </label>
              <input
                type="number"
                value={cfgDraft.freeDeliveryThresholdInr}
                onChange={(e) =>
                  setCfgDraft({
                    ...cfgDraft,
                    freeDeliveryThresholdInr: Number(e.target.value) || 500,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Flat Discount &gt;₹900 (₹)
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={cfgDraft.flatDiscountAmountInr}
                onChange={(e) =>
                  setCfgDraft({
                    ...cfgDraft,
                    flatDiscountAmountInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm tabular-nums"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B192C] cursor-pointer">
            <input
              type="checkbox"
              checked={cfgDraft.flatDiscountActive}
              onChange={(e) =>
                setCfgDraft({
                  ...cfgDraft,
                  flatDiscountActive: e.target.checked,
                })
              }
              className="accent-[#E85D04]"
            />
            <span>
              Enable Flat ₹{cfgDraft.flatDiscountAmountInr} discount on orders
              above ₹{cfgDraft.flatDiscountThresholdInr}
            </span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
              Storefront Offer Banner Text
            </label>
            <input
              type="text"
              maxLength={200}
              value={cfgDraft.offerBannerText}
              onChange={(e) =>
                setCfgDraft({ ...cfgDraft, offerBannerText: e.target.value })
              }
              className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingCfg}
            className="px-5 py-2.5 rounded-xl bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#13294B] cursor-pointer"
          >
            {savingCfg ? 'Saving Settings...' : 'Save Shop & Offer Rules'}
          </button>
        </form>
      )}

      {/* TAB 4: RIDER DISPATCH */}
      {activeTab === 'dispatch' && (
        <form
          onSubmit={handleSaveDispatch}
          className="max-w-2xl bg-white rounded-2xl border border-[#0B192C]/10 p-6 space-y-4 shadow-xs"
        >
          <h2 className="font-display text-lg font-bold text-[#0B192C]">
            Delivery Partner Real GPS Update
          </h2>
          <p className="text-xs text-[#0B192C]/65">
            Update real delivery-agent coordinates for an active order. Customer
            tracking maps reflect these updates live without simulated GPS
            movement.
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
              Target Order
            </label>
            <select
              value={dispatchOrderId}
              onChange={(e) => setDispatchOrderId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm bg-white"
            >
              <option value="">Select an order...</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} · {o.customerName} ({o.orderStatus})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Delivery Partner Name
              </label>
              <input
                type="text"
                required
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Suresh K."
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Partner Mobile Number
              </label>
              <input
                type="tel"
                required
                value={driverPhone}
                onChange={(e) => setDriverPhone(e.target.value)}
                placeholder="8825507957"
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Latitude
              </label>
              <input
                type="text"
                value={driverLat}
                onChange={(e) => setDriverLat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
                Longitude
              </label>
              <input
                type="text"
                value={driverLng}
                onChange={(e) => setDriverLng(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={handleUseRiderGps}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#0B192C]/20 text-xs font-semibold text-[#0B192C] hover:bg-[#FAF8F5] cursor-pointer"
            >
              <LocateFixed className="w-4 h-4 text-[#E85D04]" aria-hidden="true" />
              <span>Use Current GPS</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B192C]/70 mb-1">
              Delivery Note
            </label>
            <input
              type="text"
              value={driverNote}
              onChange={(e) => setDriverNote(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#0B192C]/20 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingDispatch}
            className="px-5 py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold cursor-pointer"
          >
            {savingDispatch ? 'Updating...' : 'Publish Rider Location'}
          </button>
        </form>
      )}
    </section>
  );
}
