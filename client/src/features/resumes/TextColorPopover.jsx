import { useState, useRef, useEffect } from 'react';
import { TEXT_COLOR_TOKENS, resolveTextColor } from './typographyDefaults';

const SWATCHES = [
  { key: 'text', label: 'Text' },
  { key: 'accent', label: 'Accent' },
  { key: 'muted', label: 'Muted' },
  { key: 'link', label: 'Link' },
  { key: 'custom', label: 'Custom' },
];

export default function TextColorPopover({
  value,
  accentColor,
  label,
  onChange,
  onFocusRow,
  onBlurRow,
}) {
  const [open, setOpen] = useState(false);
  const dotRef = useRef(null);
  const popoverRef = useRef(null);
  const swatchRefs = useRef([]);
  const customInputRef = useRef(null);

  const resolvedColor = resolveTextColor(value, accentColor);
  const isCustom =
    value && !['text', 'accent', 'muted', 'link'].includes(value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        dotRef.current &&
        !dotRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        dotRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [open]);

  const handleSwatchKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      swatchRefs.current[(idx + 1) % SWATCHES.length]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      swatchRefs.current[(idx - 1 + SWATCHES.length) % SWATCHES.length]?.focus();
    }
  };

  return (
    <div className="relative">
      <button
        ref={dotRef}
        type="button"
        aria-label={`${label} color`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onFocus={onFocusRow}
        onBlur={onBlurRow}
        className="h-6 w-6 rounded-full border border-slate-300 shadow-xs cursor-pointer transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-1"
        style={{ backgroundColor: resolvedColor }}
      />

      {open && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={`${label} color options`}
          className="absolute right-0 top-8 z-30 w-52 rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg"
        >
          <div className="grid grid-cols-5 gap-1.5">
            {SWATCHES.map((sw, idx) => {
              const isSelected =
                sw.key === 'custom' ? isCustom : value === sw.key;
              const bg =
                sw.key === 'custom'
                  ? isCustom
                    ? resolvedColor
                    : 'conic-gradient(from 0deg, #ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)'
                  : sw.key === 'accent'
                  ? accentColor || '#1e293b'
                  : TEXT_COLOR_TOKENS[sw.key];

              if (sw.key === 'custom') {
                return (
                  <div key={sw.key} className="flex flex-col items-center gap-1">
                    <button
                      ref={(el) => {
                        swatchRefs.current[idx] = el;
                      }}
                      type="button"
                      aria-label={`Custom ${label} color`}
                      onClick={() => customInputRef.current?.click()}
                      onKeyDown={(e) => handleSwatchKeyDown(e, idx)}
                      className={`h-6 w-6 rounded-full border cursor-pointer ${
                        isSelected
                          ? 'ring-2 ring-slate-900 ring-offset-1 border-slate-900'
                          : 'border-slate-300'
                      }`}
                      style={{ background: bg }}
                    />
                    <input
                      ref={customInputRef}
                      type="color"
                      aria-label={`Pick custom ${label} color`}
                      value={isCustom ? resolvedColor : '#0f172a'}
                      onChange={(e) => onChange?.(e.target.value)}
                      className="sr-only"
                    />
                    <span className="text-[10px] text-slate-600">{sw.label}</span>
                  </div>
                );
              }

              return (
                <div key={sw.key} className="flex flex-col items-center gap-1">
                  <button
                    ref={(el) => {
                      swatchRefs.current[idx] = el;
                    }}
                    type="button"
                    aria-label={`${sw.label} ${label} color`}
                    onClick={() => {
                      onChange?.(sw.key);
                      setOpen(false);
                      dotRef.current?.focus();
                    }}
                    onKeyDown={(e) => handleSwatchKeyDown(e, idx)}
                    className={`h-6 w-6 rounded-full border cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-slate-900 ring-offset-1 border-slate-900'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: bg }}
                  />
                  <span className="text-[10px] text-slate-600">{sw.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
