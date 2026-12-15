import { useMemo, useState } from 'react';
import { ArrowLeft, Search, SlidersHorizontal, X } from 'lucide-react';
import { BUSINESS_INFO, MENU_CATEGORIES } from '../data/menuData';
import type { CartItem, FoodCategory, MenuItem } from '../types/menu';
import {
  type DietaryFilter,
  getCategoryCounts,
  type MenuSortOption,
  queryMenuItems,
} from '../utils/menuLogic';
import { MenuCard } from './MenuCard';

interface FullMenuPageProps {
  items: MenuItem[];
  cart: CartItem[];
  onAdd: (item: MenuItem) => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
  onSelectDish: (item: MenuItem) => void;
  onBackHome: () => void;
}

const DIETARY_OPTIONS: { value: DietaryFilter; label: string }[] = [
  { value: 'all', label: 'All Diets' },
  { value: 'veg', label: 'Veg' },
  { value: 'egg', label: 'Egg' },
  { value: 'non-veg', label: 'Non-Veg' },
];

const QUICK_SEARCH_TERMS = [
  'அத்தோ',
  'சூப்',
  'பெஜ்ஜியோ',
  'Mohinga',
  'Chicken',
  'Prawn',
];

export function FullMenuPage({
  items,
  cart,
  onAdd,
  onIncrement,
  onDecrement,
  onSelectDish,
  onBackHome,
}: FullMenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [dietary, setDietary] = useState<DietaryFilter>('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<MenuSortOption>('featured');

  const categoryCounts = useMemo(
    () => getCategoryCounts(items, MENU_CATEGORIES),
    [items]
  );

  const filteredItems = useMemo(
    () =>
      queryMenuItems(items, {
        category: selectedCategory,
        searchQuery,
        dietary,
        availableOnly,
        sortBy,
      }),
    [items, selectedCategory, searchQuery, dietary, availableOnly, sortBy]
  );

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    searchQuery.trim().length > 0 ||
    dietary !== 'all' ||
    availableOnly ||
    sortBy !== 'featured';

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setDietary('all');
    setAvailableOnly(false);
    setSortBy('featured');
  };

  const getQuantity = (itemId: string) =>
    cart.find((entry) => entry.item.id === itemId)?.quantity ?? 0;

  return (
    <div className="bg-[#FAF8F5] min-h-screen pb-16">
      {/* Deep Navy Menu Header */}
      <section className="bg-[#0B192C] text-white border-b border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-[#FFB703] transition-colors mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="font-tamil text-base sm:text-lg font-semibold text-[#FFB703]">
                நண்பன் அத்தோ கடை · முழு உணவுப் பட்டியல்
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1 [text-wrap:balance]">
                Complete Food Menu &amp; Search
              </h1>
              <p className="text-sm sm:text-base text-white/75 mt-2 max-w-2xl">
                Explore all {items.length} authentic Chennai-Burmese dishes
                freshly prepared at {BUSINESS_INFO.englishName}, Tiruvottiyur.
                Search in Tamil or English, filter by category or diet, and add
                straight to your cart.
              </p>
            </div>

            <div className="text-xs sm:text-sm text-white/80 tabular-nums shrink-0">
              <span>Min. Order ₹{BUSINESS_INFO.minOrderInr}</span>
              <span aria-hidden="true" className="mx-2 text-white/40">
                ·
              </span>
              <span>
                Free Delivery ₹{BUSINESS_INFO.freeDeliveryThresholdInr}+
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Controls */}
      <section
        aria-label="Menu search and filters"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8"
      >
        <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-5 sm:p-6 space-y-5">
          {/* Top Row: Bilingual Search + Dietary + Sort */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            {/* Search Input */}
            <div className="lg:col-span-5">
              <label htmlFor="full-menu-search" className="sr-only">
                Search food by Tamil or English name
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#0B192C]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="full-menu-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Tamil or English (e.g. அத்தோ, சூப், Mohinga)"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#0B192C]/15 text-sm text-[#0B192C] placeholder:text-[#0B192C]/45 focus:outline-none focus:bg-white focus:border-[#E85D04] focus:ring-2 focus:ring-[#E85D04]/20"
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

            {/* Dietary Segmented Filter */}
            <div className="lg:col-span-4 flex items-center gap-1 p-1 bg-[#FAF8F5] rounded-xl border border-[#0B192C]/10 overflow-x-auto">
              {DIETARY_OPTIONS.map((opt) => {
                const active = dietary === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDietary(opt.value)}
                    aria-pressed={active}
                    className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B192C] text-white'
                        : 'text-[#0B192C]/70 hover:text-[#0B192C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Sort Select + Available Toggle */}
            <div className="lg:col-span-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <label htmlFor="menu-sort" className="sr-only">
                  Sort dishes
                </label>
                <div className="relative flex items-center">
                  <SlidersHorizontal
                    className="w-3.5 h-3.5 text-[#0B192C]/55 absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <select
                    id="menu-sort"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as MenuSortOption)
                    }
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#0B192C]/15 text-xs sm:text-sm font-medium text-[#0B192C] focus:outline-none focus:border-[#E85D04] cursor-pointer"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name-asc">Name: A to Z</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Search Suggestions + Availability Checkbox */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center flex-wrap gap-2 text-xs">
              <span className="text-[#0B192C]/60 font-medium">
                Quick search:
              </span>
              {QUICK_SEARCH_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setSearchQuery(term)}
                  className="px-2.5 py-1 rounded-md bg-[#FAF8F5] hover:bg-[#E85D04]/10 text-[#0B192C]/80 hover:text-[#E85D04] font-medium transition-colors cursor-pointer"
                >
                  {term}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0B192C]/80 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="w-4 h-4 rounded accent-[#E85D04] cursor-pointer"
              />
              <span>Available items only</span>
            </label>
          </div>

          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Complete menu categories"
            className="flex items-center gap-1.5 w-full min-w-0 overflow-x-auto pt-3 border-t border-[#0B192C]/8 pb-1"
          >
            {MENU_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              const count = categoryCounts[category] ?? 0;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#0B192C] text-white'
                      : 'bg-[#FAF8F5] text-[#0B192C]/75 border border-[#0B192C]/10 hover:text-[#0B192C] hover:border-[#0B192C]/25'
                  }`}
                >
                  {category} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Count Bar */}
        <div className="flex items-center justify-between gap-4 mt-6 mb-5">
          <p className="text-sm font-medium text-[#0B192C]/75 tabular-nums">
            Showing <strong className="text-[#0B192C]">{filteredItems.length}</strong>{' '}
            of {items.length} dishes
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs sm:text-sm font-semibold text-[#E85D04] hover:underline cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>

        {/* Dish Grid or Empty State */}
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#0B192C]/10 p-12 text-center max-w-lg mx-auto my-8">
            <p className="font-display text-lg font-bold text-[#0B192C]">
              No matching dishes found
            </p>
            <p className="text-sm text-[#0B192C]/70 mt-1.5">
              Try clearing your search or switching category and dietary
              filters.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#0B192C] text-white text-sm font-semibold hover:bg-[#13294B] transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {filteredItems.map((item) => (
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
      </section>
    </div>
  );
}
