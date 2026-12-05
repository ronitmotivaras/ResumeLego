import { useRef } from 'react';

/**
 * Shared segmented control (radio group) with dark selected state,
 * aria-checked, and arrow-key navigation.
 */
export default function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel,
  className = '',
}) {
  const btnRefs = useRef([]);

  const handleKeyDown = (e, idx) => {
    if (options.length === 0) return;
    let nextIdx = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = (idx + 1) % options.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = (idx - 1 + options.length) % options.length;
    }
    if (nextIdx !== null) {
      onChange?.(options[nextIdx].value);
      btnRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`grid gap-1.5 ${className}`}
      style={{ gridTemplateColumns: `repeat(${Math.max(options.length, 1)}, minmax(0, 1fr))` }}
    >
      {options.map((opt, idx) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active || (value == null && idx === 0) ? 0 : -1}
            onClick={() => onChange?.(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
