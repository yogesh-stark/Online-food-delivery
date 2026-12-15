export interface ShopStatusResult {
  isOpen: boolean;
  label: string;
  detail: string;
  istMinutesOfDay: number;
}

export const SHOP_OPEN_MINUTES = 7 * 60; // 7:00 AM
export const SHOP_CLOSE_MINUTES = 22 * 60; // 10:00 PM

function parseTimeToMinutes(hhmm: string, fallback: number): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return fallback;
  return Number(match[1]) * 60 + Number(match[2]);
}

function format12Hour(totalMinutes: number): string {
  const hrs24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const period = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 || 12;
  return `${hrs12}:${String(mins).padStart(2, '0')} ${period}`;
}

/**
 * Returns minutes elapsed since midnight in Asia/Kolkata (IST, UTC+05:30).
 */
export function getIstMinutesOfDay(date: Date = new Date()): number {
  const istOffsetMinutes = 5 * 60 + 30;
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  return (utcMinutes + istOffsetMinutes) % (24 * 60);
}

/**
 * Evaluates whether Nanban Atho Kadai is open based on IST operating hours
 * and manual admin override.
 */
export function getShopStatus(
  date: Date = new Date(),
  manualClosedOverride = false,
  openingTime = '07:00',
  closingTime = '22:00'
): ShopStatusResult {
  const openMins = parseTimeToMinutes(openingTime, SHOP_OPEN_MINUTES);
  const closeMins = parseTimeToMinutes(closingTime, SHOP_CLOSE_MINUTES);
  const istMinutes = getIstMinutesOfDay(date);
  const withinOperatingHours =
    istMinutes >= openMins && istMinutes < closeMins;

  const hoursLabel = `${format12Hour(openMins)} – ${format12Hour(closeMins)}`;

  if (manualClosedOverride) {
    return {
      isOpen: false,
      label: 'Temporarily Closed',
      detail: `Kitchen is temporarily paused · Regular hours ${hoursLabel}`,
      istMinutesOfDay: istMinutes,
    };
  }

  if (withinOperatingHours) {
    return {
      isOpen: true,
      label: 'Open Now',
      detail: `${hoursLabel} IST · Fresh orders accepted`,
      istMinutesOfDay: istMinutes,
    };
  }

  return {
    isOpen: false,
    label: 'Closed Now',
    detail: `Opens daily at ${format12Hour(openMins)} IST · Regular hours ${hoursLabel}`,
    istMinutesOfDay: istMinutes,
  };
}
