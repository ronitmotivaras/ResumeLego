const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatSingleDate(val) {
  if (!val) return '';
  const trimmed = String(val).trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase() === 'present') return 'Present';

  const ymMatch = trimmed.match(/^(\d{4})-(\d{1,2})$/);
  if (ymMatch) {
    const mIdx = parseInt(ymMatch[2], 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return `${MONTHS[mIdx]} ${ymMatch[1]}`;
    }
  }

  const myMatch = trimmed.match(/^([A-Za-z]{3})\s+(\d{4})$/);
  if (myMatch) {
    const m = MONTHS.find((mo) => mo.toLowerCase() === myMatch[1].toLowerCase());
    if (m) return `${m} ${myMatch[2]}`;
  }

  if (/^\d{4}$/.test(trimmed)) return trimmed;

  // Legacy free text: show as saved
  return trimmed;
}

export function formatDateRange(start, end) {
  const s = formatSingleDate(start);
  const e = formatSingleDate(end);
  if (s && e) {
    if (s === e) return s; // Same month & year (or same year-only): show once
    return `${s} – ${e}`;
  }
  return s || e || '';
}
