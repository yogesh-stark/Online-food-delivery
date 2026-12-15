import { Percent, ShieldCheck, Truck } from 'lucide-react';
import {
  DEFAULT_SHOP_CONFIG,
  type ShopConfigData,
} from '../utils/checkoutLogic';

interface OffersStripProps {
  shopConfig?: ShopConfigData;
}

export function OffersStrip({
  shopConfig = DEFAULT_SHOP_CONFIG,
}: OffersStripProps) {
  return (
    <section
      id="offers"
      aria-labelledby="offers-heading"
      className="bg-[#F3EFE9] border-b border-[#0B192C]/10 py-12"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm font-semibold text-[#E85D04]">
              இன்றைய சலுகைகள் · Today&apos;s Offers &amp; Delivery Terms
            </p>
            <h2
              id="offers-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C] mt-1"
            >
              Transparent Local Pricing &amp; Delivery
            </h2>
          </div>
          <p className="text-sm text-[#0B192C]/70 max-w-md">
            {shopConfig.offerBannerText ||
              'Delivery fees follow exact road distance within 5 km of our Tiruvottiyur kitchen — never surge priced.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-[#0B192C]/10 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#0B192C]/60 mb-3">
                <span>01. Order Value</span>
                <ShieldCheck
                  className="w-5 h-5 text-[#E85D04]"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B192C] tabular-nums">
                Minimum Order ₹{shopConfig.minOrderInr}
              </h3>
              <p className="text-sm text-[#0B192C]/75 mt-2 leading-relaxed">
                Combine Atho, Mohinga, Bejjiyo, and Soups starting from ₹20 to
                reach the ₹{shopConfig.minOrderInr} minimum cart value for
                doorstep delivery.
              </p>
            </div>
            <p className="text-xs font-medium text-[#0B192C]/60 pt-3 border-t border-[#0B192C]/8">
              Direct UPI QR &amp; Mobile Payment ({' '}
              <span className="tabular-nums">8825507957</span>) · No COD
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#0B192C]/10 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#0B192C]/60 mb-3">
                <span>02. Free Delivery</span>
                <Truck
                  className="w-5 h-5 text-[#E85D04]"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B192C] tabular-nums">
                Free Delivery on ₹{shopConfig.freeDeliveryThresholdInr}+
              </h3>
              <p className="text-sm text-[#0B192C]/75 mt-2 leading-relaxed">
                Orders of ₹{shopConfig.freeDeliveryThresholdInr} or above
                qualify for zero delivery charges anywhere within our 5 km
                Tiruvottiyur delivery radius.
              </p>
            </div>
            <p className="text-xs font-medium text-[#0B192C]/60 pt-3 border-t border-[#0B192C]/8 tabular-nums">
              Slabs below ₹{shopConfig.freeDeliveryThresholdInr}: 1 km ₹25 · 2 km
              ₹40 · 3 km ₹60 · 4 km ₹80 · 5 km ₹100
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#0B192C]/10 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-[#0B192C]/60 mb-3">
                <span>03. Family Feast Offer</span>
                <Percent
                  className="w-5 h-5 text-[#E85D04]"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-display text-xl font-bold text-[#0B192C] tabular-nums">
                {shopConfig.flatDiscountActive &&
                shopConfig.flatDiscountAmountInr > 0
                  ? `Flat ₹${shopConfig.flatDiscountAmountInr} Off Above ₹${shopConfig.flatDiscountThresholdInr}`
                  : `Feast Offer Above ₹${shopConfig.flatDiscountThresholdInr}`}
              </h3>
              <p className="text-sm text-[#0B192C]/75 mt-2 leading-relaxed">
                {shopConfig.flatDiscountActive &&
                shopConfig.flatDiscountAmountInr > 0
                  ? `Ordering for family or friends? Carts above ₹${shopConfig.flatDiscountThresholdInr} unlock an instant ₹${shopConfig.flatDiscountAmountInr} flat discount plus free delivery.`
                  : `Orders above ₹${shopConfig.flatDiscountThresholdInr} include free local delivery within 5 km of Tiruvottiyur.`}
              </p>
            </div>
            <p className="text-xs font-medium text-[#0B192C]/60 pt-3 border-t border-[#0B192C]/8">
              {shopConfig.flatDiscountActive &&
              shopConfig.flatDiscountAmountInr > 0
                ? `Applied automatically on orders > ₹${shopConfig.flatDiscountThresholdInr}`
                : 'Managed live by Nanban Atho Kadai'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
