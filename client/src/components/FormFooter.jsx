import Button from './Button';

/**
 * Shared dialog footer: optional "Also save to your library" checkbox,
 * quiet Cancel button, and one dark primary button.
 */
export default function FormFooter({
  showSaveToLibrary = false,
  saveToLibrary = true,
  onToggleSaveToLibrary,
  onCancel,
  primaryLabel = 'Add to resume',
  isSubmitting = false,
  formId,
  onPrimaryClick,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        {showSaveToLibrary && (
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={saveToLibrary}
              onChange={(e) => onToggleSaveToLibrary?.(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            Also save to your library
          </label>
        )}
      </div>
      <div className="flex items-center gap-2 ml-auto">
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type={formId ? 'submit' : 'button'}
          form={formId}
          size="sm"
          disabled={isSubmitting}
          onClick={onPrimaryClick}
        >
          {primaryLabel}
        </Button>
      </div>
    </div>
  );
}
