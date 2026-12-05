import { useRef, useEffect } from 'react';
import { Plus, X } from 'lucide-react';
import SortableList from './SortableList';
import DragHandle from './DragHandle';

/**
 * Shared handle-only sortable bullet list editor.
 * Enter in a bullet adds a new bullet below and moves focus to it.
 */
export default function BulletListEditor({
  bullets = [],
  onChange,
  placeholder = 'Describe an impact or achievement',
}) {
  const inputRefs = useRef({});
  const pendingFocusId = useRef(null);

  useEffect(() => {
    if (pendingFocusId.current && inputRefs.current[pendingFocusId.current]) {
      inputRefs.current[pendingFocusId.current].focus();
      pendingFocusId.current = null;
    }
  }, [bullets]);

  const addBulletAfter = (index) => {
    const newId = `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const next = [...bullets];
    next.splice(index + 1, 0, { id: newId, text: '' });
    pendingFocusId.current = newId;
    onChange?.(next);
  };

  return (
    <div className="space-y-2">
      <SortableList
        items={bullets}
        getId={(b) => b.id}
        onReorder={onChange}
        renderItem={(b, { dragHandleProps }) => {
          const idx = bullets.findIndex((item) => item.id === b.id);
          return (
            <div className="flex items-center gap-1.5 mb-1.5 last:mb-0">
              <DragHandle {...dragHandleProps} aria-label="Reorder bullet" />
              <input
                ref={(el) => {
                  if (el) inputRefs.current[b.id] = el;
                }}
                type="text"
                value={b.text}
                onChange={(e) => {
                  const next = [...bullets];
                  next[idx] = { ...b, text: e.target.value };
                  onChange?.(next);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addBulletAfter(idx);
                  }
                }}
                placeholder={placeholder}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (bullets.length === 1) {
                    onChange?.([{ id: b.id, text: '' }]);
                  } else {
                    onChange?.(bullets.filter((item) => item.id !== b.id));
                  }
                }}
                aria-label="Remove bullet"
                className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        }}
      />
      <button
        type="button"
        onClick={() => addBulletAfter(bullets.length - 1)}
        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
        Add bullet
      </button>
    </div>
  );
}
