import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDeliveryFee,
  computeCartSummary,
  filterMenuItems,
  getCategoryCounts,
  queryMenuItems,
} from './menuLogic';
import { INITIAL_MENU_ITEMS, MENU_CATEGORIES } from '../data/menuData';
import type { MenuItem } from '../types/menu';

const SAMPLE_ITEMS: MenuItem[] = [
  {
    id: 'atho',
    tamilName: 'அத்தோ',
    englishName: 'Atho',
    priceInr: 90,
    category: 'Atho',
    dietary: 'veg',
    description: 'Hand-tossed Burmese noodles with crispy garlic and tamarind oil.',
    imageUrl: '/src/assets/images/dish_egg_atho_1797295826182.jpg',
    isAvailable: true,
    isBestSeller: true,
  },
  {
    id: 'banana-stem-soup',
    tamilName: 'வாழைத்தண்டு சூப்',
    englishName: 'Banana Stem Soup',
    priceInr: 25,
    category: 'Soups',
    dietary: 'veg',
    description: 'Hot peppery vazhaithandu soup with fresh coriander.',
    imageUrl: '/src/assets/images/dish_banana_stem_soup_1797295827090.jpg',
    isAvailable: false,
  },
  {
    id: 'chicken-atho',
    tamilName: 'சிக்கன் அத்தோ',
    englishName: 'Chicken Atho',
    priceInr: 150,
    category: 'Chicken',
    dietary: 'non-veg',
    description: 'Spiced shredded chicken tossed with Burmese rice noodles.',
    imageUrl: '/src/assets/images/dish_chicken_atho_1797295825563.jpg',
    isAvailable: true,
    isPopular: true,
  },
];

test('filterMenuItems filters by category and bilingual search', () => {
  assert.equal(filterMenuItems(SAMPLE_ITEMS, 'All', '').length, 3);
  assert.equal(filterMenuItems(SAMPLE_ITEMS, 'Soups', '').length, 1);
  assert.equal(filterMenuItems(SAMPLE_ITEMS, 'All', 'அத்தோ').length, 2);
  assert.equal(filterMenuItems(SAMPLE_ITEMS, 'All', 'banana').length, 1);
});

test('queryMenuItems filters by dietary, availability, and sorts by price or name', () => {
  assert.equal(queryMenuItems(SAMPLE_ITEMS, { dietary: 'veg' }).length, 2);
  assert.equal(queryMenuItems(SAMPLE_ITEMS, { dietary: 'non-veg' }).length, 1);
  assert.equal(queryMenuItems(SAMPLE_ITEMS, { availableOnly: true }).length, 2);

  const byPriceAsc = queryMenuItems(SAMPLE_ITEMS, { sortBy: 'price-asc' });
  assert.equal(byPriceAsc[0].id, 'banana-stem-soup');
  assert.equal(byPriceAsc[2].id, 'chicken-atho');

  const byPriceDesc = queryMenuItems(SAMPLE_ITEMS, { sortBy: 'price-desc' });
  assert.equal(byPriceDesc[0].id, 'chicken-atho');

  const byName = queryMenuItems(SAMPLE_ITEMS, { sortBy: 'name-asc' });
  assert.equal(byName[0].id, 'atho');
  assert.equal(byName[1].id, 'banana-stem-soup');
});

test('getCategoryCounts computes exact counts across all 19 authentic menu items', () => {
  const counts = getCategoryCounts(INITIAL_MENU_ITEMS, MENU_CATEGORIES);
  assert.equal(counts.All, 19);
  assert.equal(counts.Soups, 5);
  assert.equal(counts.Chicken, 3);
  assert.equal(counts.Prawn, 1);
  assert.equal(counts['Special Items'], 3);
});

test('calculateDeliveryFee applies km slabs, ceiling rounding, free threshold, and 5 km cap', () => {
  assert.deepEqual(calculateDeliveryFee(0.8, 250), {
    deliverable: true,
    feeInr: 25,
    roundedKm: 1,
  });
  assert.deepEqual(calculateDeliveryFee(2.3, 300), {
    deliverable: true,
    feeInr: 60,
    roundedKm: 3,
  });
  assert.deepEqual(calculateDeliveryFee(4.9, 500), {
    deliverable: true,
    feeInr: 0,
    roundedKm: 5,
  });
  const outOfRange = calculateDeliveryFee(5.2, 600);
  assert.equal(outOfRange.deliverable, false);
});

test('computeCartSummary enforces minimum order and free delivery thresholds', () => {
  const belowMin = computeCartSummary([{ item: SAMPLE_ITEMS[0], quantity: 1 }]);
  assert.equal(belowMin.subtotalInr, 90);
  assert.equal(belowMin.meetsMinimumOrder, false);
  assert.equal(belowMin.amountToMinimumInr, 110);

  const aboveFree = computeCartSummary([{ item: SAMPLE_ITEMS[2], quantity: 4 }]);
  assert.equal(aboveFree.subtotalInr, 600);
  assert.equal(aboveFree.meetsMinimumOrder, true);
  assert.equal(aboveFree.qualifiesFreeDelivery, true);
});
