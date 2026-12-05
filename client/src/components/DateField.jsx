const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function parseDateValue(val = '') {
  const trimmed = (val || '').trim();
  if (!trimmed) return { month: '', year: '', isCustom: false };
  const myMatch = trimmed.match(/^([A-Za-z]{3})\s+(\d{4})$/);
  if (myMatch) {
    const m = MONTHS.find((mo) => mo.toLowerCase() === myMatch[1].toLowerCase());
    if (m) return { month: m, year: myMatch[2], isCustom: false };
  }
  const yMatch = trimmed.match(/^(\d{4})$/);
  if (yMatch) {
    return { month: '', year: yMatch[1], isCustom: false };
  }
  return { month: '', year: '', isCustom: true, customText: trimmed };
}

export function compareDateValues(startVal, endVal) {
  const s = parseDateValue(startVal);
  const e = parseDateValue(endVal);
  if (s.isCustom || e.isCustom || !s.year || !e.year) return 0;
  const sYear = Number(s.year);
  const eYear = Number(e.year);
  if (sYear !== eYear) return sYear - eYear;
  if (s.month && e.month) {
    return MONTHS.indexOf(s.month) - MONTHS.indexOf(e.month);
  }
  return 0;
}

/**
 * Shared Month / Year dropdown date picker.
 * Stores "Jun 2025" or "2025" (year-only mode). Preserves legacy free-text as Custom.
 */
export default function DateField({
  label,
  value = '',
  onChange,
  disabled = false,
  yearOnly = false,
  error,
}) {
  const parsed = parseDateValue(value);
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = currentYear + 10; y >= 1980; y--) {
    years.push(String(y));
  }

  const handleMonthChange = (m) => {
    if (!m && !parsed.year) {
      onChange?.('');
    } else if (m && parsed.year) {
      onChange?.(`${m} ${parsed.year}`);
    } else if (m && !parsed.year) {
      onChange?.(`${m} ${currentYear}`);
    } else {
      onChange?.(parsed.year);
    }
  };

  const handleYearChange = (y) => {
    if (!y) {
      onChange?.('');
    } else if (parsed.month) {
      onChange?.(`${parsed.month} ${y}`);
    } else {
      onChange?.(y);
    }
  };

  return (
    <div>
      {label && (
        <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
      )}
      {parsed.isCustom ? (
        <div className="flex items-center gap-1.5">
          <span className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 truncate">
            Custom: {parsed.customText}
          </span>
          {!disabled && (
            <button
              type="button"
              onClick={() => onChange?.('')}
              className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer shrink-0"
            >
              Clear
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <select
            disabled={disabled}
            value={parsed.month}
            onChange={(e) => handleMonthChange(e.target.value)}
            aria-label={`${label || 'Date'} month`}
            className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">{yearOnly ? 'Month (opt)' : 'Month'}</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            disabled={disabled}
            value={parsed.year}
            onChange={(e) => handleYearChange(e.target.value)}
            aria-label={`${label || 'Date'} year`}
            className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">Year</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {value && !disabled && (
            <button
              type="button"
              onClick={() => onChange?.('')}
              className="text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              title="Clear date"
            >
              Clear
            </button>
          )}
        </div>
      )}
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
