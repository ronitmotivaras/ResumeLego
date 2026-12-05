import { Pencil, Plus, X } from 'lucide-react';
import DragHandle from '../../components/DragHandle';

/**
 * Reusable card for an item already added to the current resume section.
 * Used by Experience now, and designed for Projects and Education later.
 */
export function AddedItemCard({
  dragHandleProps,
  icon: Icon,
  iconBg = 'bg-slate-100',
  iconColor = 'text-slate-600',
  title,
  subtitle,
  meta,
  onEdit,
  onRemove,
  editLabel = 'Edit',
  removeLabel = 'Remove from this resume',
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-start gap-2">
      <div className="pt-0.5 shrink-0">
        <DragHandle {...dragHandleProps} aria-label="Reorder item" />
      </div>
      {Icon && (
        <div
          className={`h-7 w-7 rounded-md ${iconBg} ${iconColor} flex items-center justify-center shrink-0 mt-0.5`}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-slate-900 leading-snug line-clamp-2 break-words">
          {title}
        </div>
        {subtitle && (
          <div className="text-[11px] text-slate-600 leading-snug line-clamp-2 break-words mt-0.5">
            {subtitle}
          </div>
        )}
        {meta && (
          <div className="text-[11px] text-slate-400 leading-snug mt-1">
            {meta}
          </div>
        )}
      </div>
      <div className="flex items-center gap-0.5 shrink-0">
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={editLabel}
            title={editLabel}
            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={removeLabel}
            title={removeLabel}
            className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Reusable card for a library item not yet added to the current resume section.
 */
export function LibraryItemCard({
  icon: Icon,
  iconBg = 'bg-slate-100',
  iconColor = 'text-slate-600',
  title,
  subtitle,
  meta,
  previewText,
  onAdd,
  addLabel = 'Add to resume',
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
      <div className="flex items-start gap-2.5">
        {Icon && (
          <div
            className={`h-7 w-7 rounded-md ${iconBg} ${iconColor} flex items-center justify-center shrink-0 mt-0.5`}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-xs font-medium text-slate-900 leading-snug line-clamp-2 break-words">
            {title}
          </div>
          {subtitle && (
            <div className="text-[11px] text-slate-600 leading-snug line-clamp-2 break-words mt-0.5">
              {subtitle}
            </div>
          )}
          {meta && (
            <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
              {meta}
            </div>
          )}
        </div>
      </div>
      {previewText && (
        <p className="text-[11px] text-slate-500 leading-snug line-clamp-2 break-words">
          {previewText}
        </p>
      )}
      <button
        type="button"
        onClick={onAdd}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
      >
        <Plus className="h-3 w-3" />
        {addLabel}
      </button>
    </div>
  );
}
