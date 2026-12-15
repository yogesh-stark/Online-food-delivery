import { useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { MENU_CATEGORIES } from '../data/menuData';
import type { CartItem, FoodCategory, MenuItem } from '../types/menu';
import { filterMenuItems } from '../utils/menuLogic';
import { MenuCard } from './MenuCard';

interface MenuPreviewSectionProps {
  items: MenuItem[];
  cart: CartItem[];
  onAdd: (item: MenuItem) => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onSelectDish: (item: MenuItem) => void;
  onOpenFullMenu: () => void;
}

export function MenuPreviewSection({
  items,
  cart,
  onAdd,
  onIncrement,
  onDecrement,
  onSelectDish,
  onOpenFullMenu,
}: MenuPreviewSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const isFiltered =
    selectedCategory !== 'All' || searchQuery.trim().length > 0;

  const filteredItems = filterMenuItems(items, selectedCategory, searchQuery);
  const displayedItems = isFiltered
    ? filteredItems
    : filteredItems.filter((item) => item.featuredOnHome);

  const getQuantity = (itemId: string) =>
    cart.find((entry) => entry.item.id === itemId)?.quantity ?? 0;

  return (
    <section
      id="menu-preview"
      aria-labelledby="menu-heading"
      className="py-14 lg:py-16 bg-[#FAF8F5]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Bilingual Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-sm font-semibold text-[#E85D04]">
              சுவையான பர்மா உணவுகள் · Authentic Street Food Menu
            </p>
            <h2
              id="menu-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C] mt-1"
            >
              {isFiltered
                ? 'Filtered Menu Results'
                : 'Popular Dishes & Best Sellers'}
            </h2>
            <p className="text-sm text-[#0B192C]/70 mt-1.5 tabular-nums">
              Showing {displayedItems.length} of {items.length} fresh dishes in
              Tamil &amp; English.
            </p>
          </div>

          {/* Search Input */}
          <div className="w-full lg:w-96">
            <label htmlFor="menu-search" className="sr-only">
              Search dishes by Tamil or English name
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#0B192C]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in Tamil or English (e.g. அத்தோ, Mohinga)"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white border border-[#0B192C]/15 text-sm text-[#0B192C] placeholder:text-[#0B192C]/45 focus:outline-none focus:border-[#E85D04] focus:ring-2 focus:ring-[#E85D04]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#0B192C]/50 hover:text-[#0B192C] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Category Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 min-w-0">
          <div
            role="tablist"
            aria-label="Food categories"
            className="flex items-center gap-1.5 w-full sm:w-auto min-w-0 overflow-x-auto pb-1"
          >
            {MENU_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B192C] text-white'
                      : 'bg-white text-[#0B192C]/75 border border-[#0B192C]/12 hover:text-[#0B192C] hover:border-[#0B192C]/25'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenFullMenu}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E85D04] text-[#E85D04] hover:bg-[#E85D04] hover:text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore Full Menu ({items.length})</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Empty State or 3-Column Uniform Grid */}
        {displayedItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-10 text-center max-w-lg mx-auto">
            <p className="font-display text-lg font-bold text-[#0B192C]">
              No matching dishes found
            </p>
            <p className="text-sm text-[#0B192C]/70 mt-1.5">
              Try searching for &ldquo;Atho&rdquo;, &ldquo;அத்தோ&rdquo;,
              &ldquo;Mohinga&rdquo;, or &ldquo;Soup&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#13294B] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {displayedItems.map((item) => (
              <MenuCard
                key={item.id}
                item={item}
                quantity={getQuantity(item.id)}
                onAdd={onAdd}
                onIncrement={onIncrement}
                onDecrement={onDecrement}
                onSelectDish={onSelectDish}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
