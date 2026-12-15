import { Clock, MapPin, Phone } from 'lucide-react';
import { BUSINESS_INFO } from '../data/menuData';
import { BrandLogo } from './BrandLogo';
import type { AppView } from './Header';

interface FooterProps {
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer
      id="contact"
      className="bg-[#0B192C] text-white border-t border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <BrandLogo className="w-10 h-10 shrink-0" />
              <div>
                <p className="font-display text-lg font-bold text-white">
                  {BUSINESS_INFO.englishName}
                </p>
                <p className="font-tamil text-sm font-semibold text-[#FFB703]">
                  {BUSINESS_INFO.tamilName}
                </p>
              </div>
            </div>
            <p className="text-sm text-white/75 leading-relaxed max-w-md pt-1">
              Authentic Burmese-Chennai street food kitchen serving fresh
              hand-tossed Atho, Mohinga, Bejjiyo Masala, and Banana Stem Soup
              across Tiruvottiyur.
            </p>
          </div>

          {/* Contact & Hours */}
          <div className="md:col-span-4 space-y-3 text-sm">
            <h3 className="font-display text-sm font-semibold text-[#FFB703]">
              Kitchen &amp; Delivery Details
            </h3>
            <div className="flex items-start gap-2.5 text-white/80">
              <MapPin
                className="w-4 h-4 text-[#FFB703] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {BUSINESS_INFO.addressLine}, {BUSINESS_INFO.cityStatePin}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-white/80">
              <Phone
                className="w-4 h-4 text-[#FFB703] shrink-0"
                aria-hidden="true"
              />
              <a
                href={`tel:${BUSINESS_INFO.phone}`}
                className="hover:text-[#FFB703] transition-colors tabular-nums font-medium"
              >
                +91 {BUSINESS_INFO.phone}
              </a>
            </div>
            <div className="flex items-center gap-2.5 text-white/80">
              <Clock
                className="w-4 h-4 text-[#FFB703] shrink-0"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                Daily: {BUSINESS_INFO.openingHourLabel} –{' '}
                {BUSINESS_INFO.closingHourLabel} IST
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-3 text-sm">
            <h3 className="font-display text-sm font-semibold text-[#FFB703]">
              Quick Navigation
            </h3>
            <ul className="space-y-2 text-white/80">
              <li>
                <a
                  href="#home"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home', 'home');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#menu"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('menu');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Complete Food Menu
                </a>
              </li>
              <li>
                <a
                  href="#offers"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home', 'offers');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Today&apos;s Offers &amp; Delivery Slabs
                </a>
              </li>
              <li>
                <a
                  href="#orders"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('orders');
                  }}
                  className="hover:text-white transition-colors"
                >
                  My Orders &amp; Live Tracking
                </a>
              </li>
              <li>
                <a
                  href="#reviews"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('home', 'reviews');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Customer Reviews
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <p>
            © {new Date().getFullYear()} {BUSINESS_INFO.englishName} (
            {BUSINESS_INFO.tamilName}). All rights reserved.
          </p>
          <p>
            Delivers within 5 km road distance of Tiruvottiyur, Chennai 600019
          </p>
        </div>
      </div>
    </footer>
  );
}
