import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { AuthModal } from './components/AuthModal';
import { CartPreviewDrawer } from './components/CartPreviewDrawer';
import { CheckoutPage } from './components/CheckoutPage';
import { DishDetailModal } from './components/DishDetailModal';
import { Footer } from './components/Footer';
import { FullMenuPage } from './components/FullMenuPage';
import { type AppView, Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MenuPreviewSection } from './components/MenuPreviewSection';
import { MyOrdersPage } from './components/MyOrdersPage';
import { OffersStrip } from './components/OffersStrip';
import { OrderTrackingView } from './components/OrderTrackingView';
import { ProfilePage } from './components/ProfilePage';
import { ReviewsSection } from './components/ReviewsSection';
import { useAuth } from './contexts/AuthContext';
import { INITIAL_MENU_ITEMS } from './data/menuData';
import { testConnection } from './firebase';
import {
  subscribeMenuItems,
  subscribeShopConfig,
} from './services/firestoreService';
import type { CartItem, MenuItem } from './types/menu';
import {
  DEFAULT_SHOP_CONFIG,
  type ShopConfigData,
} from './utils/checkoutLogic';
import { computeCartSummary } from './utils/menuLogic';
import { getShopStatus } from './utils/shopHours';

const CART_STORAGE_KEY = 'nanban_atho_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function resolveViewFromHash(): AppView {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'menu') return 'menu';
  if (hash === 'checkout') return 'checkout';
  if (hash === 'orders') return 'orders';
  if (hash === 'profile') return 'profile';
  if (hash === 'admin') return 'admin';
  if (hash.startsWith('track/')) return 'track';
  return 'home';
}

function resolveTrackOrderIdFromHash(): string {
  const hash = window.location.hash.replace(/^#/, '');
  return hash.startsWith('track/') ? hash.slice('track/'.length) : '';
}

export default function App() {
  const { user, isAdmin, profile } = useAuth();
  const [activeView, setActiveView] = useState<AppView>(resolveViewFromHash);
  const [trackOrderId, setTrackOrderId] = useState<string>(
    resolveTrackOrderIdFromHash
  );
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<MenuItem | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [shopConfig, setShopConfig] =
    useState<ShopConfigData>(DEFAULT_SHOP_CONFIG);
  const [shopStatus, setShopStatus] = useState(() =>
    getShopStatus(
      new Date(),
      DEFAULT_SHOP_CONFIG.manualClosedOverride,
      DEFAULT_SHOP_CONFIG.openingTime,
      DEFAULT_SHOP_CONFIG.closingTime
    )
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Google Maps Demo Key Case A Quota Warning Listener
  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Verify Firestore connection on mount
  useEffect(() => {
    void testConnection();
  }, []);

  // Live menu & shop config subscriptions
  useEffect(() => {
    const unsubMenu = subscribeMenuItems((items) => {
      if (items.length > 0) {
        setMenuItems(items);
      } else {
        setMenuItems(INITIAL_MENU_ITEMS);
      }
    });
    const unsubConfig = subscribeShopConfig((cfg) => {
      setShopConfig(cfg);
      setShopStatus(
        getShopStatus(
          new Date(),
          cfg.manualClosedOverride,
          cfg.openingTime,
          cfg.closingTime
        )
      );
    });
    return () => {
      unsubMenu();
      unsubConfig();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    setShopStatus(
      getShopStatus(
        new Date(),
        shopConfig.manualClosedOverride,
        shopConfig.openingTime,
        shopConfig.closingTime
      )
    );
    const timer = window.setInterval(() => {
      setShopStatus(
        getShopStatus(
          new Date(),
          shopConfig.manualClosedOverride,
          shopConfig.openingTime,
          shopConfig.closingTime
        )
      );
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [
    shopConfig.manualClosedOverride,
    shopConfig.openingTime,
    shopConfig.closingTime,
  ]);

  useEffect(() => {
    const onHashChange = () => {
      const nextView = resolveViewFromHash();
      setActiveView(nextView);
      if (nextView === 'track') {
        setTrackOrderId(resolveTrackOrderIdFromHash());
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view !== 'home') {
      const targetHash =
        view === 'track' && trackOrderId ? `#track/${trackOrderId}` : `#${view}`;
      window.history.replaceState(null, '', targetHash);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const hash = sectionId ? `#${sectionId}` : '#home';
    window.history.replaceState(null, '', hash);
    window.requestAnimationFrame(() => {
      if (!sectionId || sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  };

  const handleOpenTrackOrder = (orderId: string) => {
    setTrackOrderId(orderId);
    setActiveView('track');
    window.history.replaceState(null, '', `#track/${orderId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddItem = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((entry) => entry.item.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.item.id === item.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const handleIncrement = (itemId: string) => {
    setCart((prev) =>
      prev.map((entry) =>
        entry.item.id === itemId
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry
      )
    );
  };

  const handleDecrement = (itemId: string) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.item.id === itemId
            ? { ...entry, quantity: entry.quantity - 1 }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemove = (itemId: string) => {
    setCart((prev) => prev.filter((entry) => entry.item.id !== itemId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const cartSummary = computeCartSummary(cart);
  const selectedDishQuantity = selectedDish
    ? (cart.find((entry) => entry.item.id === selectedDish.id)?.quantity ?? 0)
    : 0;

  const userLabel =
    profile?.fullName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    user?.phoneNumber ||
    'Account';

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  return (
    <APIProvider apiKey={mapsApiKey} language="en" region="IN">
      <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#0B192C]">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner,
              visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Header
          activeView={activeView}
          cartItemCount={cartSummary.itemCount}
          cartSubtotalInr={cartSummary.subtotalInr}
          isSignedIn={Boolean(user)}
          isAdmin={isAdmin}
          userLabel={userLabel}
          onNavigate={handleNavigate}
          onOpenCart={() => setCartOpen(true)}
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        <main className="flex-1">
          {activeView === 'menu' ? (
            <FullMenuPage
              items={menuItems}
              cart={cart}
              onAdd={handleAddItem}
              onIncrement={handleIncrement}
              onDecrement={handleDecrement}
              onSelectDish={setSelectedDish}
              onBackHome={() => handleNavigate('home', 'home')}
            />
          ) : activeView === 'checkout' ? (
            <CheckoutPage
              cart={cart}
              shopConfig={shopConfig}
              shopStatus={shopStatus}
              onIncrement={handleIncrement}
              onDecrement={handleDecrement}
              onRemove={handleRemove}
              onClearCart={handleClearCart}
              onOpenAuth={() => setAuthModalOpen(true)}
              onBackToMenu={() => handleNavigate('menu')}
              onOrderConfirmed={handleOpenTrackOrder}
            />
          ) : activeView === 'orders' ? (
            <MyOrdersPage
              onOpenAuth={() => setAuthModalOpen(true)}
              onSelectOrder={handleOpenTrackOrder}
              onBrowseMenu={() => handleNavigate('menu')}
            />
          ) : activeView === 'track' ? (
            <OrderTrackingView
              orderId={trackOrderId}
              onBackToOrders={() => handleNavigate('orders')}
            />
          ) : activeView === 'profile' ? (
            <ProfilePage
              onOpenAuth={() => setAuthModalOpen(true)}
              onGoToOrders={() => handleNavigate('orders')}
            />
          ) : activeView === 'admin' ? (
            <AdminDashboardPage
              menuItems={menuItems}
              shopConfig={shopConfig}
              onOpenAuth={() => setAuthModalOpen(true)}
            />
          ) : (
            <>
              <HeroSection
                shopStatus={shopStatus}
                onOrderNow={() => handleNavigate('menu')}
              />
              <OffersStrip shopConfig={shopConfig} />
              <MenuPreviewSection
                items={menuItems}
                cart={cart}
                onAdd={handleAddItem}
                onIncrement={handleIncrement}
                onDecrement={handleDecrement}
                onSelectDish={setSelectedDish}
                onOpenFullMenu={() => handleNavigate('menu')}
              />
              <ReviewsSection />
            </>
          )}
        </main>

        <Footer onNavigate={handleNavigate} />

        <DishDetailModal
          dish={selectedDish}
          quantity={selectedDishQuantity}
          onClose={() => setSelectedDish(null)}
          onAdd={handleAddItem}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
        />

        <CartPreviewDrawer
          isOpen={cartOpen}
          cart={cart}
          shopIsOpen={shopStatus.isOpen}
          shopStatusLabel={shopStatus.label}
          onClose={() => setCartOpen(false)}
          onBrowseMenu={() => handleNavigate('menu')}
          onProceedToCheckout={() => handleNavigate('checkout')}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onRemove={handleRemove}
          onClearCart={handleClearCart}
        />

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
        />
      </div>
    </APIProvider>
  );
}
