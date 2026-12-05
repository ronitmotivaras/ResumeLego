import { useState, useEffect } from 'react';
import { Minus, Plus } from 'lucide-react';

function formatStepperValue(v) {
  const num = Number(v);
  if (Number.isNaN(num)) return '';
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 10) / 10);
}

export default function Stepper({
  value,
  onChange,
  min = 8,
  max = 36,
  step = 0.5,
  ariaLabel,
  onFocusInput,
  onBlurInput,
}) {
  const [draft, setDraft] = useState(formatStepperValue(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatStepperValue(value));
    }
  }, [value, focused]);

  const dec = () => {
    const next = Math.max(min, Math.round((value - step) * 100) / 100);
    onChange?.(next);
  };
  const inc = () => {
    const next = Math.min(max, Math.round((value + step) * 100) / 100);
    onChange?.(next);
  };

  const commit = () => {
    const parsed = parseFloat(draft);
    if (draft.trim() === '' || Number.isNaN(parsed)) {
      setDraft(formatStepperValue(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    const rounded = Math.round(clamped / step) * step;
    const finalVal = Math.round(rounded * 100) / 100;
    onChange?.(finalVal);
    setDraft(formatStepperValue(finalVal));
  };

  return (
    <div
      className="inline-flex items-center rounded-md border border-slate-200 bg-white text-xs"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        onClick={dec}
        disabled={value <= min}
        aria-label={`Decrease ${ariaLabel || ''}`.trim()}
        className="flex h-6 w-5 items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer rounded-l-md focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <Minus className="h-3 w-3" />
      </button>
      <input
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        value={focused ? draft : formatStepperValue(value)}
        onFocus={() => {
          setFocused(true);
          setDraft(formatStepperValue(value));
          onFocusInput?.();
        }}
        onBlur={() => {
          setFocused(false);
          commit();
          onBlurInput?.();
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
            e.currentTarget.blur();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            inc();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            dec();
          }
        }}
        className="w-9 text-center font-medium tabular-nums text-slate-800 bg-transparent focus:outline-none"
      />
      <button
        type="button"
        onClick={inc}
        disabled={value >= max}
        aria-label={`Increase ${ariaLabel || ''}`.trim()}
        className="flex h-6 w-5 items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer rounded-r-md focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}
