import { useState } from 'react';
import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export type AppView =
  | 'home'
  | 'menu'
  | 'checkout'
  | 'orders'
  | 'track'
  | 'profile'
  | 'admin';

interface HeaderProps {
  activeView: AppView;
  cartItemCount: number;
  cartSubtotalInr: number;
  isSignedIn: boolean;
  isAdmin: boolean;
  userLabel: string;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

const BASE_NAV_ITEMS: { label: string; view: AppView; sectionId?: string }[] = [
  { label: 'Home', view: 'home', sectionId: 'home' },
  { label: 'Menu', view: 'menu' },
  { label: 'Offers', view: 'home', sectionId: 'offers' },
  { label: 'My Orders', view: 'orders' },
  { label: 'Contact', view: 'home', sectionId: 'contact' },
];

export function Header({
  activeView,
  cartItemCount,
  cartSubtotalInr,
  isSignedIn,
  isAdmin,
  userLabel,
  onNavigate,
  onOpenCart,
  onOpenAuth,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: AppView, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#0B192C]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 md:gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('home', 'home');
          }}
          className="flex items-center gap-2 text-[#0B192C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85D04] rounded-md"
        >
          <BrandLogo className="w-8 h-8 shrink-0" />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight">
            Nanban Atho Kadai
          </span>
        </a>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#0B192C]/75"
        >
          {BASE_NAV_ITEMS.map((item) => {
            const isActive =
              (item.view === 'menu' && activeView === 'menu') ||
              (item.view === 'orders' &&
                (activeView === 'orders' || activeView === 'track')) ||
              (item.label === 'Home' && activeView === 'home');
            return (
              <a
                key={item.label}
                href={item.view === 'menu' ? '#menu' : `#${item.sectionId || item.view}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.view, item.sectionId);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85D04] ${
                  isActive
                    ? 'text-[#E85D04] border-[#E85D04] font-semibold'
                    : 'border-transparent hover:text-[#E85D04] hover:border-[#E85D04]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          {isAdmin && (
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('admin');
              }}
              aria-current={activeView === 'admin' ? 'page' : undefined}
              className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activeView === 'admin'
                  ? 'text-[#E85D04] border-[#E85D04] font-semibold'
                  : 'border-transparent hover:text-[#E85D04] hover:border-[#E85D04]'
              }`}
            >
              Admin
            </a>
          )}
        </nav>

        {/* Zone 3: Account + Primary Cart CTA + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => (isSignedIn ? handleNavClick('profile') : onOpenAuth())}
            aria-label={isSignedIn ? `Profile: ${userLabel}` : 'Sign in'}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#0B192C]/15 text-xs font-semibold text-[#0B192C] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-[#E85D04]" aria-hidden="true" />
            <span>{isSignedIn ? userLabel : 'Login'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={
              cartItemCount > 0
                ? `Open cart with ${cartItemCount} items totaling ₹${cartSubtotalInr}`
                : 'Open order cart'
            }
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg bg-[#0B192C] text-white text-xs sm:text-sm font-semibold hover:bg-[#13294B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85D04]"
          >
            <ShoppingBag
              className="w-4 h-4 text-[#FFB703] shrink-0"
              aria-hidden="true"
            />
            {cartItemCount > 0 ? (
              <span className="tabular-nums">
                Cart ({cartItemCount})
                <span className="hidden sm:inline"> · ₹{cartSubtotalInr}</span>
              </span>
            ) : (
              <span>Order Now</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={
              mobileMenuOpen
                ? 'Close navigation menu'
                : 'Open navigation menu'
            }
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#0B192C]/15 text-[#0B192C] hover:bg-[#FAF8F5] transition-colors cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[#0B192C]/10 bg-white px-4 py-3 space-y-1"
        >
          {BASE_NAV_ITEMS.map((item) => {
            const isActive =
              (item.view === 'menu' && activeView === 'menu') ||
              (item.view === 'orders' &&
                (activeView === 'orders' || activeView === 'track')) ||
              (item.label === 'Home' && activeView === 'home');
            return (
              <a
                key={item.label}
                href={item.view === 'menu' ? '#menu' : `#${item.sectionId || item.view}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.view, item.sectionId);
                }}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#FAF8F5] text-[#E85D04] font-semibold'
                    : 'text-[#0B192C] hover:bg-[#FAF8F5] hover:text-[#E85D04]'
                }`}
              >
                {item.label}
              </a>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (isSignedIn) {
                handleNavClick('profile');
              } else {
                onOpenAuth();
              }
            }}
            className="w-full text-left block px-3 py-2.5 rounded-lg text-sm font-medium text-[#0B192C] hover:bg-[#FAF8F5] cursor-pointer"
          >
            {isSignedIn ? `Profile (${userLabel})` : 'Login / Register'}
          </button>

          {isAdmin && (
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('admin');
              }}
              className={`block px-3 py-2.5 rounded-lg text-sm font-semibold ${
                activeView === 'admin'
                  ? 'bg-[#FAF8F5] text-[#E85D04]'
                  : 'text-[#0B192C] hover:bg-[#FAF8F5]'
              }`}
            >
              Admin Dashboard
            </a>
          )}
        </nav>
      )}
    </header>
  );
}
