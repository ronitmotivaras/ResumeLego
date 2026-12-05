import { GripVertical } from 'lucide-react';

export default function DragHandle({
  attributes = {},
  listeners = {},
  setActivatorNodeRef,
  isDragging = false,
  className = '',
  'aria-label': ariaLabel = 'Drag to reorder',
}) {
  return (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      onClick={(e) => e.stopPropagation()}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center rounded p-1 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900 transition-opacity ${
        isDragging ? 'cursor-grabbing text-slate-700' : 'cursor-grab'
      } ${className}`}
    >
      <GripVertical className="h-4 w-4" />
    </button>
  );
}
