const LOCALE = 'en-US';

export function money(value, currency, { cents = Math.abs(value) < 100 && value % 1 !== 0 } = {}) {
  const digits = cents ? 2 : 0;
  try {
    return new Intl.NumberFormat(LOCALE, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  } catch {
    return `${value.toFixed(digits)} ${currency}`;
  }
}

export const whole = value => Math.round(value).toLocaleString(LOCALE);
export const plural = (n, word, many = `${word}s`) => `${whole(n)} ${n === 1 ? word : many}`;
export const hourName = hour => `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`;
export const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString(LOCALE, { month: 'long' }));
export const SHORT_MONTHS = MONTHS.map(name => name.slice(0, 3));
export const day = t => new Date(t).toLocaleDateString(LOCALE, { month: 'long', day: 'numeric' });
export const clip = (text, max) => text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
