export function formatINR(amount, opts = {}) {
  if (amount == null || isNaN(amount)) return '—';
  const { abbreviated = true, prefix = '₹' } = opts;
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abbreviated) {
    if (abs >= 10_000_000) return `${sign}${prefix}${(abs / 10_000_000).toFixed(2)} Cr`;
    if (abs >= 100_000) return `${sign}${prefix}${(abs / 100_000).toFixed(2)} L`;
    if (abs >= 1_000) return `${sign}${prefix}${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}${prefix}${abs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatCurrencyIntl(amount, currencyCode = 'USD') {
  if (amount == null || isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    notation: Math.abs(amount) >= 1_000_000 ? 'compact' : 'standard',
    compactDisplay: 'short',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCurrency(amount, currency = 'INR') {
  if (currency === 'INR') return formatINR(amount);
  return formatCurrencyIntl(amount, currency);
}

export function formatPct(value, decimals = 1) {
  if (value == null) return '—';
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatNumber(num) {
  if (num == null || isNaN(num)) return '—';
  return num.toLocaleString('en-IN');
}
