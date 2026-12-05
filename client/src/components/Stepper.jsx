import { Minus, Plus } from 'lucide-react';

export default function Stepper({
  value,
  onChange,
  min = 8,
  max = 36,
  step = 0.5,
  ariaLabel,
}) {
  const dec = () => {
    const next = Math.max(min, Math.round((value - step) * 100) / 100);
    onChange?.(next);
  };
  const inc = () => {
    const next = Math.min(max, Math.round((value + step) * 100) / 100);
    onChange?.(next);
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
        aria-label="Decrease"
        className="flex h-6 w-6 items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer rounded-l-md focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <Minus className="h-3 w-3" />
      </button>
      <span className="min-w-[2.25rem] text-center font-medium tabular-nums text-slate-800 px-1">
        {value}
      </span>
      <button
        type="button"
        onClick={inc}
        disabled={value >= max}
        aria-label="Increase"
        className="flex h-6 w-6 items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer rounded-r-md focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}
