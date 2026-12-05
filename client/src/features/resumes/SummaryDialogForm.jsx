import { useState, useId, useRef, useEffect } from 'react';
import CenteredDialog from '../../components/CenteredDialog';
import FormFooter from '../../components/FormFooter';
import ConfirmDialog from '../../components/ConfirmDialog';

/**
 * Centered dialog form for creating or editing a Summary.
 * Width ~480px, focus starts in the Summary textarea, Ctrl+Enter submits.
 */
export default function SummaryDialogForm({
  open,
  mode = 'create',
  initialValues = {},
  showSaveToLibrary = true,
  defaultSaveToLibrary = true,
  isLibraryItem = false,
  isSubmitting = false,
  onSubmit,
  onClose,
}) {
  const formId = useId();
  const [label, setLabel] = useState(initialValues.label || '');
  const [content, setContent] = useState(initialValues.content || initialValues.text || '');
  const [saveToLibrary, setSaveToLibrary] = useState(defaultSaveToLibrary);
  const [error, setError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      textareaRef.current?.focus();
    }, 10);
    return () => clearTimeout(t);
  }, [open]);

  const isDirty = () => {
    if (mode === 'create') {
      return Boolean(label.trim() || content.trim());
    }
    return (
      label !== (initialValues.label || '') ||
      content !== (initialValues.content || initialValues.text || '')
    );
  };

  const requestClose = () => {
    if (isDirty()) {
      setConfirmDiscard(true);
    } else {
      onClose?.();
    }
  };

  const submitForm = () => {
    const trimmed = content.trim();
    if (!trimmed) {
      setError('Enter your summary');
      textareaRef.current?.focus();
      return;
    }
    setError('');
    onSubmit?.(
      {
        label: label.trim().slice(0, 60) || 'Summary',
        content: trimmed.slice(0, 800),
      },
      { saveToLibrary }
    );
  };

  return (
    <>
      <CenteredDialog
        open={open}
        title={mode === 'edit' ? 'Edit summary' : 'New summary'}
        subtitle="Write a short introduction for your resume."
        size="md"
        onClose={requestClose}
        footer={
          <FormFooter
            showSaveToLibrary={showSaveToLibrary}
            saveToLibrary={saveToLibrary}
            onToggleSaveToLibrary={setSaveToLibrary}
            onCancel={requestClose}
            primaryLabel={mode === 'edit' ? 'Save changes' : 'Add to resume'}
            isSubmitting={isSubmitting}
            formId={formId}
          />
        }
      >
        <form
          id={formId}
          onSubmit={(e) => {
            e.preventDefault();
            submitForm();
          }}
          className="space-y-4"
        >
          {mode === 'edit' && isLibraryItem && (
            <p className="text-[11px] text-slate-500">
              Changes update your library and every resume that uses this.
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Title
            </label>
            <input
              type="text"
              maxLength={60}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Frontend Developer"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Only you see this name. It does not show on the resume.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Summary <span className="text-red-500">*</span>
            </label>
            <textarea
              ref={textareaRef}
              rows={6}
              maxLength={800}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (error) setError('');
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  submitForm();
                }
              }}
              placeholder="Write your summary"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none resize-y"
            />
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Tip: 2 to 4 sentences works best.</span>
              <span className="text-slate-400 tabular-nums">{content.length} / 800</span>
            </div>
            {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
          </div>
        </form>
      </CenteredDialog>

      <ConfirmDialog
        isOpen={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Discard changes?"
        message="You have unsaved text in this form. Are you sure you want to close?"
        confirmLabel="Discard"
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose?.();
        }}
      />
    </>
  );
}
