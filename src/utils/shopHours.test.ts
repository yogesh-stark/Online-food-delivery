import test from 'node:test';
import assert from 'node:assert/strict';
import { getIstMinutesOfDay, getShopStatus } from './shopHours';

function istDate(hour: number, minute: number): Date {
  // Construct UTC equivalent of Asia/Kolkata (UTC+05:30)
  const totalIstMinutes = hour * 60 + minute;
  const utcMinutes = (totalIstMinutes - 330 + 1440) % 1440;
  const utcHour = Math.floor(utcMinutes / 60);
  const utcMin = utcMinutes % 60;
  return new Date(Date.UTC(2026, 11, 14, utcHour, utcMin, 0));
}

test('getIstMinutesOfDay converts UTC to IST accurately', () => {
  assert.equal(getIstMinutesOfDay(istDate(7, 0)), 7 * 60);
  assert.equal(getIstMinutesOfDay(istDate(22, 0)), 22 * 60);
});

test('shop opens at 7:00 AM IST and stays open until 9:59 PM IST', () => {
  assert.equal(getShopStatus(istDate(6, 59)).isOpen, false);
  assert.equal(getShopStatus(istDate(7, 0)).isOpen, true);
  assert.equal(getShopStatus(istDate(14, 30)).isOpen, true);
  assert.equal(getShopStatus(istDate(21, 59)).isOpen, true);
  assert.equal(getShopStatus(istDate(22, 0)).isOpen, false);
});

test('manualClosedOverride closes shop even during operating hours', () => {
  const status = getShopStatus(istDate(12, 0), true);
  assert.equal(status.isOpen, false);
  assert.equal(status.label, 'Temporarily Closed');
});
