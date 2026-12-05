import { X } from 'lucide-react';

/**
 * Shared chip input: Enter or comma adds a chip, paste splits by comma/newline,
 * deduplicates case-insensitively, max 40 chars per item, Backspace removes last chip.
 */
export default function ChipInput({
  chips = [],
  onChange,
  inputValue = '',
  onInputChange,
  placeholder = 'Type an item, press Enter',
  hint,
  maxLength = 40,
}) {
  const addItems = (rawList) => {
    const existingLower = new Set(chips.map((c) => c.toLowerCase()));
    const next = [...chips];
    for (const raw of rawList) {
      const trimmed = raw.trim().slice(0, maxLength);
      if (!trimmed) continue;
      const lower = trimmed.toLowerCase();
      if (existingLower.has(lower)) continue;
      existingLower.add(lower);
      next.push(trimmed);
    }
    onChange?.(next);
  };

  return (
    <div>
      <div className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 focus-within:border-slate-900">
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-1.5">
            {chips.map((chip, idx) => (
              <span
                key={`${chip}-${idx}`}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-800"
              >
                {chip}
                <button
                  type="button"
                  onClick={() => onChange?.(chips.filter((_, i) => i !== idx))}
                  aria-label={`Remove ${chip}`}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange?.(e.target.value)}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text');
            if (pasted.includes(',') || pasted.includes('\n')) {
              e.preventDefault();
              addItems(pasted.split(/[,\n]+/));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              const val = inputValue.trim().replace(/,$/, '');
              if (val) {
                addItems([val]);
                onInputChange?.('');
              }
            } else if (e.key === 'Backspace' && !inputValue && chips.length > 0) {
              onChange?.(chips.slice(0, -1));
            }
          }}
          placeholder={placeholder}
          className="w-full text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
      </div>
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}
