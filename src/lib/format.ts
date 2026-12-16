const JAKARTA_TZ = 'Asia/Jakarta';

/**
 * Format an integer IDR amount using Indonesian dot thousand separators.
 * Example: 150000 -> "Rp 150.000", -25000 -> "-Rp 25.000"
 */
export function formatIDR(
  amount: number,
  options?: {
    signed?: boolean;
    masked?: boolean;
    type?: 'expense' | 'income' | 'transfer';
  }
): string {
  if (options?.masked) {
    return 'Rp ••••••';
  }

  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (options?.type === 'expense') {
    return `-Rp ${formatted}`;
  }
  if (options?.type === 'income') {
    return `+Rp ${formatted}`;
  }
  if (options?.signed) {
    if (rounded > 0) return `+Rp ${formatted}`;
    if (rounded < 0) return `-Rp ${formatted}`;
  } else if (rounded < 0) {
    return `-Rp ${formatted}`;
  }

  return `Rp ${formatted}`;
}

/**
 * Compact IDR formatting for tight chart axes and mobile badges.
 * Tooltips and detail rows should still use formatIDR().
 */
export function formatCompactIDR(amount: number, masked = false): string {
  if (masked) return 'Rp •••';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${sign}Rp ${val} M`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${sign}Rp ${val} jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}Rp ${val} rb`;
  }
  return `${sign}Rp ${abs}`;
}

/**
 * Parse a user-entered IDR string (e.g. "150.000", "Rp 28.500") into an integer.
 */
export function parseIDRInput(raw: string | number): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Math.round(raw) : 0;
  }
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isSafeInteger(parsed) ? parsed : 0;
}

/**
 * Return 'YYYY-MM-DD' in Asia/Jakarta timezone for a Date or ISO string.
 */
export function getJakartaDateKey(input: Date | string): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: JAKARTA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

/**
 * Return current 'YYYY-MM' in Asia/Jakarta timezone.
 */
export function getCurrentJakartaMonth(now: Date = new Date()): string {
  return getJakartaDateKey(now).slice(0, 7);
}

/**
 * Compute UTC start & exclusive end Date bounds for a 'YYYY-MM' month in Asia/Jakarta (UTC+7).
 */
export function getJakartaMonthBounds(month: string): { start: Date; end: Date } {
  const [yStr, mStr] = month.split('-');
  const year = Number.parseInt(yStr, 10);
  const monthIdx = Number.parseInt(mStr, 10) - 1;
  // Asia/Jakarta is fixed UTC+7 (no DST)
  const startUtcMs = Date.UTC(year, monthIdx, 1, -7, 0, 0, 0);
  const endUtcMs = Date.UTC(year, monthIdx + 1, 1, -7, 0, 0, 0);
  return { start: new Date(startUtcMs), end: new Date(endUtcMs) };
}

/**
 * Format a transaction date group heading ("Hari Ini", "Kemarin", or "Senin, 14 Des 2026").
 */
export function formatDateGroupLabel(dateKey: string, now: Date = new Date()): string {
  const todayKey = getJakartaDateKey(now);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayKey = getJakartaDateKey(yesterday);

  if (dateKey === todayKey) return 'Hari Ini';
  if (dateKey === yesterdayKey) return 'Kemarin';

  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 5, 0, 0));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(noonUtc);
}

/**
 * Format time in HH:mm WIB.
 */
export function formatTimeWIB(input: Date | string): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Format 'YYYY-MM' into Indonesian month label e.g. "Desember 2026".
 */
export function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-').map((n) => Number.parseInt(n, 10));
  const date = new Date(Date.UTC(y, m - 1, 15, 5, 0, 0));
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Return previous 'YYYY-MM' string.
 */
export function getPreviousMonth(month: string): string {
  const [y, m] = month.split('-').map((n) => Number.parseInt(n, 10));
  const d = new Date(Date.UTC(y, m - 2, 15));
  const py = d.getUTCFullYear();
  const pm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${py}-${pm}`;
}
