const SHORT_DATE_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

const FULL_DATE_FMT = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const TODAY_BANNER_FMT = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

const shortDateCache = new Map<string, string>();
const fullDateCache = new Map<string, string>();

let cachedTodayISO = '';
let cachedTodayExpiry = 0;

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayISO(): string {
  const now = Date.now();
  if (now < cachedTodayExpiry && cachedTodayISO) {
    return cachedTodayISO;
  }
  const d = new Date(now);
  cachedTodayISO = toISODate(d);
  // Expire every 15 seconds to handle midnight rollover accurately without per-call Date/string allocations
  cachedTodayExpiry = now + 15_000;
  return cachedTodayISO;
}

export function offsetISODate(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return toISODate(date);
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return 'No date';
  const cached = shortDateCache.get(isoDate);
  if (cached !== undefined) return cached;

  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;

  const formatted = SHORT_DATE_FMT.format(new Date(y, m - 1, d));
  if (shortDateCache.size > 500) shortDateCache.clear();
  shortDateCache.set(isoDate, formatted);
  return formatted;
}

export function formatFullDate(isoDate: string): string {
  if (!isoDate) return 'No date';
  const cached = fullDateCache.get(isoDate);
  if (cached !== undefined) return cached;

  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;

  const formatted = FULL_DATE_FMT.format(new Date(y, m - 1, d));
  if (fullDateCache.size > 500) fullDateCache.clear();
  fullDateCache.set(isoDate, formatted);
  return formatted;
}

export function isTodayISO(isoDate: string): boolean {
  return isoDate === getTodayISO();
}

export function isOverdueISO(isoDate: string): boolean {
  if (!isoDate) return false;
  return isoDate < getTodayISO();
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatTodayBanner(): string {
  return TODAY_BANNER_FMT.format(new Date());
}
