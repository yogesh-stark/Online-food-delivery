import { useState } from 'react';
import { ArrowRight, Clock, MapPin, Phone, Truck, Utensils } from 'lucide-react';
import { BUSINESS_INFO, HERO_IMAGE_URL } from '../data/menuData';
import type { ShopStatusResult } from '../utils/shopHours';

interface HeroSectionProps {
  shopStatus: ShopStatusResult;
  onOrderNow?: () => void;
}

export function HeroSection({ shopStatus, onOrderNow }: HeroSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section
      id="home"
      className="bg-[#0B192C] text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              {/* Unboxed status + location metadata */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFB703]">
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{shopStatus.label}</span>
                </span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>
                  {BUSINESS_INFO.openingHourLabel} –{' '}
                  {BUSINESS_INFO.closingHourLabel} IST
                </span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>Tiruvottiyur, Chennai 600019</span>
              </div>

              <div className="space-y-2">
                <p className="font-tamil text-xl sm:text-2xl font-semibold text-[#FFB703] tracking-normal">
                  {BUSINESS_INFO.tamilName}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] text-white [text-wrap:balance]">
                  Authentic Chennai Burmese Atho, Tossed Fresh Daily
                </h1>
              </div>

              <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-xl">
                Hand-tossed spicy Atho, steaming Mohinga, crispy Bejjiyo Masala,
                and peppery Banana Stem Soup prepared to order at{' '}
                <strong className="text-white font-semibold">
                  {BUSINESS_INFO.englishName}
                </strong>{' '}
                and delivered hot within {BUSINESS_INFO.deliveryRadiusKm} km of
                Tiruvottiyur.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              {onOrderNow ? (
                <button
                  type="button"
                  onClick={onOrderNow}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white font-semibold text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB703]"
                >
                  <span>Order Now</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <a
                  href="#menu-preview"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white font-semibold text-base transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB703]"
                >
                  <span>Order Now</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
              <a
                href="#offers"
                className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-white/25 hover:bg-white/10 text-white font-medium text-base transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFB703]"
              >
                Today&apos;s Offers
              </a>
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[260px] sm:min-h-[340px] lg:h-full rounded-2xl overflow-hidden border border-white/15 bg-[#13294B]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Steaming bowl of Nanban Atho Kadai hand-tossed Burmese Atho with masala boiled egg, crispy fried garlic, peanuts, and banana stem soup"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#13294B] to-[#0B192C]">
                  <Utensils
                    className="w-12 h-12 text-[#FFB703] mb-3"
                    aria-hidden="true"
                  />
                  <p className="font-tamil text-xl font-semibold text-[#FFB703]">
                    {BUSINESS_INFO.tamilName}
                  </p>
                  <p className="text-sm text-white/75 mt-1">
                    Fresh Burmese Atho &amp; Vazhaithandu Soup
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 sm:h-28 bg-gradient-to-t from-[#071221]/95 via-[#071221]/70 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 text-white">
                <div>
                  <p className="font-tamil text-base font-semibold text-[#FFB703]">
                    அத்தோ &amp; வாழைத்தண்டு சூப்
                  </p>
                  <p className="text-xs sm:text-sm text-white/90">
                    Signature Burmese Atho paired with hot peppery soup
                  </p>
                </div>
                <span className="font-display text-lg font-bold tabular-nums text-white shrink-0">
                  From ₹20
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Highlights Strip below Hero Split */}
        <div className="mt-10 pt-8 border-t border-white/12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <MapPin
              className="w-5 h-5 text-[#FFB703] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-white">
                Tiruvottiyur, Chennai 600019
              </p>
              <p className="text-xs text-white/70 mt-0.5">
                5 km road-distance home delivery
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock
              className="w-5 h-5 text-[#FFB703] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-white tabular-nums">
                7:00 AM – 10:00 PM
              </p>
              <p className="text-xs text-white/70 mt-0.5">
                {shopStatus.detail}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Truck
              className="w-5 h-5 text-[#FFB703] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-white tabular-nums">
                Free Delivery ₹500+
              </p>
              <p className="text-xs text-white/70 mt-0.5 tabular-nums">
                Min. order ₹200 · Slabs ₹25 – ₹100
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone
              className="w-5 h-5 text-[#FFB703] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <a
                href={`tel:${BUSINESS_INFO.phone}`}
                className="text-sm font-semibold text-white hover:text-[#FFB703] transition-colors tabular-nums"
              >
                {BUSINESS_INFO.phone}
              </a>
              <p className="text-xs text-white/70 mt-0.5">
                Direct Tiruvottiyur kitchen helpline
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
