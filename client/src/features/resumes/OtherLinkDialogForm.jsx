import { useState, useId, useRef } from 'react';
import CenteredDialog from '../../components/CenteredDialog';
import FormFooter from '../../components/FormFooter';
import ConfirmDialog from '../../components/ConfirmDialog';
import { normalizeLink } from '../../utils/linkUtils';

/**
 * Centered dialog form for adding (or editing) a custom "Other links" entry
 * in the resume Header panel.
 */
export default function OtherLinkDialogForm({
  open,
  initialValues = null,
  onSubmit,
  onClose,
}) {
  const formId = useId();
  const isEdit = Boolean(initialValues);
  const [name, setName] = useState(initialValues?.label ?? '');
  const [link, setLink] = useState(initialValues?.value ?? '');
  const [nameError, setNameError] = useState('');
  const [linkError, setLinkError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const nameInputRef = useRef(null);
  const linkInputRef = useRef(null);

  const isDirty = () => {
    const baseName = initialValues?.label ?? '';
    const baseLink = initialValues?.value ?? '';
    return name.trim() !== baseName.trim() || link.trim() !== baseLink.trim();
  };

  const requestClose = () => {
    if (isDirty()) {
      setConfirmDiscard(true);
    } else {
      onClose?.();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim().slice(0, 40);
    if (!trimmedName) {
      setNameError('Enter link name');
      nameInputRef.current?.focus();
      return;
    }

    const trimmedLink = link.trim();
    if (!trimmedLink) {
      setLinkError('Enter link');
      linkInputRef.current?.focus();
      return;
    }

    // Safety: only allow http:// and https:// schemes (reject javascript:, data:, etc.)
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmedLink) && !/^https?:\/\//i.test(trimmedLink)) {
      setLinkError('Enter a valid link');
      linkInputRef.current?.focus();
      return;
    }

    if (/\s/.test(trimmedLink)) {
      setLinkError('Enter a valid link');
      linkInputRef.current?.focus();
      return;
    }

    const norm = normalizeLink('custom', trimmedLink);
    if (!norm.valid) {
      setLinkError('Enter a valid link');
      linkInputRef.current?.focus();
      return;
    }

    onSubmit?.({ label: trimmedName, value: norm.href });
  };

  return (
    <>
      <CenteredDialog
        open={open}
        title={isEdit ? 'Edit link' : 'New link'}
        subtitle="Add a link to show in your header."
        size="sm"
        onClose={requestClose}
        footer={
          <FormFooter
            showSaveToLibrary={false}
            onCancel={requestClose}
            primaryLabel={isEdit ? 'Save changes' : 'Add link'}
            formId={formId}
          />
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Link name <span className="text-red-500">*</span>
            </label>
            <input
              ref={nameInputRef}
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  linkInputRef.current?.focus();
                }
              }}
              placeholder="Enter link name"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            {nameError && <p className="mt-1 text-[11px] text-red-600">{nameError}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Link <span className="text-red-500">*</span>
            </label>
            <input
              ref={linkInputRef}
              type="text"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                if (linkError) setLinkError('');
              }}
              placeholder="Enter link"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Paste a web address. We add https:// if it is missing.
            </p>
            {linkError && <p className="mt-1 text-[11px] text-red-600">{linkError}</p>}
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
