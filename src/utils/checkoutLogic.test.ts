import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canTransitionOrderStatus,
  computeCheckoutBreakdown,
  DEFAULT_SHOP_CONFIG,
  isValidUpiTransactionId,
  ORDER_NEXT_STATUS_MAP,
} from './checkoutLogic';
import type { MenuItem } from '../types/menu';

const SAMPLE_DISH: MenuItem = {
  id: 'chicken-atho',
  tamilName: 'சிக்கன் அத்தோ',
  englishName: 'Chicken Atho',
  priceInr: 150,
  category: 'Chicken',
  dietary: 'non-veg',
  description: 'Chicken Atho',
  imageUrl: '/img.jpg',
  isAvailable: true,
};

test('computeCheckoutBreakdown enforces min ₹200 and applies delivery slab below ₹500', () => {
  const belowMin = computeCheckoutBreakdown(
    [{ item: SAMPLE_DISH, quantity: 1 }],
    1.2,
    DEFAULT_SHOP_CONFIG
  );
  assert.equal(belowMin.subtotalInr, 150);
  assert.equal(belowMin.meetsMinimumOrder, false);
  assert.equal(belowMin.amountToMinimumInr, 50);

  const valid = computeCheckoutBreakdown(
    [{ item: SAMPLE_DISH, quantity: 2 }],
    1.2,
    DEFAULT_SHOP_CONFIG
  );
  assert.equal(valid.subtotalInr, 300);
  assert.equal(valid.meetsMinimumOrder, true);
  assert.equal(valid.deliveryFeeInr, 40);
  assert.equal(valid.discountInr, 0);
  assert.equal(valid.totalInr, 340);
});

test('computeCheckoutBreakdown grants free delivery at >= ₹500 and flat discount strictly > ₹900', () => {
  const at900 = computeCheckoutBreakdown(
    [{ item: SAMPLE_DISH, quantity: 6 }], // ₹900
    3.4,
    DEFAULT_SHOP_CONFIG
  );
  assert.equal(at900.deliveryFeeInr, 0);
  assert.equal(at900.discountInr, 0);
  assert.equal(at900.totalInr, 900);

  const above900 = computeCheckoutBreakdown(
    [{ item: SAMPLE_DISH, quantity: 7 }], // ₹1050
    3.4,
    { ...DEFAULT_SHOP_CONFIG, flatDiscountAmountInr: 120, flatDiscountActive: true }
  );
  assert.equal(above900.deliveryFeeInr, 0);
  assert.equal(above900.discountInr, 120);
  assert.equal(above900.totalInr, 930);
});

test('computeCheckoutBreakdown rejects distance > 5 km', () => {
  const far = computeCheckoutBreakdown(
    [{ item: SAMPLE_DISH, quantity: 2 }],
    5.05,
    DEFAULT_SHOP_CONFIG
  );
  assert.equal(far.deliverable, false);
  assert.equal(
    far.rejectionReason,
    'Sorry! We currently deliver only within 5 km of Nanban Atho Kadai.'
  );
});

test('canTransitionOrderStatus blocks regression and terminal state updates', () => {
  assert.equal(ORDER_NEXT_STATUS_MAP['Order placed'], 'Payment confirmed');
  assert.equal(
    canTransitionOrderStatus('Payment confirmed', 'Order accepted'),
    true
  );
  assert.equal(
    canTransitionOrderStatus('Food ready', 'Order accepted'),
    false
  );
  assert.equal(
    canTransitionOrderStatus('Delivered', 'Cancelled'),
    false
  );
  assert.equal(
    canTransitionOrderStatus('Cancelled', 'Order accepted'),
    false
  );
});

test('isValidUpiTransactionId validates 6-40 char alphanumeric/dash/underscore UTR references', () => {
  assert.equal(isValidUpiTransactionId('435012345678'), true);
  assert.equal(isValidUpiTransactionId('UPI-REF_98765'), true);
  assert.equal(isValidUpiTransactionId('12345'), false);
  assert.equal(isValidUpiTransactionId('bad ref with space'), false);
  assert.equal(isValidUpiTransactionId('a'.repeat(41)), false);
});
