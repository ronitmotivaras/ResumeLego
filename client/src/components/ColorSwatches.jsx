import { useEffect, useRef, useState } from 'react';
import { Pipette } from 'lucide-react';

export const ACCENT_PRESETS = [
  { label: 'Dark Slate', value: '#1e293b' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Green', value: '#16a34a' },
  { label: 'Rust', value: '#c2410c' },
  { label: 'Purple', value: '#7c3aed' },
];

export default function ColorSwatches({ value = '#1e293b', onChange }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const popoverRef = useRef(null);

  const normalized = (value || '#1e293b').toLowerCase();
  const isPreset = ACCENT_PRESETS.some((p) => p.value.toLowerCase() === normalized);

  useEffect(() => {
    if (!pickerOpen) return;
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [pickerOpen]);

  return (
    <div className="relative flex items-center gap-2.5" ref={popoverRef}>
      {ACCENT_PRESETS.map((preset) => {
        const selected = preset.value.toLowerCase() === normalized;
        return (
          <button
            key={preset.value}
            type="button"
            title={preset.label}
            aria-label={preset.label}
            aria-pressed={selected}
            onClick={() => onChange?.(preset.value)}
            style={{ backgroundColor: preset.value }}
            className={`h-6 w-6 rounded-full cursor-pointer transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${
              selected ? 'ring-2 ring-slate-900 ring-offset-2' : 'ring-1 ring-black/10'
            }`}
          />
        );
      })}

      <button
        type="button"
        title="Custom color"
        aria-label="Custom color"
        aria-pressed={!isPreset}
        onClick={() => setPickerOpen((p) => !p)}
        style={!isPreset ? { backgroundColor: value } : undefined}
        className={`flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 cursor-pointer transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${
          !isPreset ? 'ring-2 ring-slate-900 ring-offset-2 text-white' : 'bg-white text-slate-600'
        }`}
      >
        <Pipette className="h-3 w-3" />
      </button>

      {pickerOpen && (
        <div className="absolute left-0 top-8 z-40 flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5 shadow-lg">
          <input
            type="color"
            value={value || '#1e293b'}
            onChange={(e) => onChange?.(e.target.value)}
            aria-label="Pick custom color"
            className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
          />
          <input
            type="text"
            value={value || '#1e293b'}
            onChange={(e) => {
              const v = e.target.value;
              if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange?.(v);
            }}
            maxLength={7}
            aria-label="Hex color"
            className="w-20 rounded border border-slate-200 px-2 py-1 font-mono text-xs text-slate-700 focus:border-slate-400 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
