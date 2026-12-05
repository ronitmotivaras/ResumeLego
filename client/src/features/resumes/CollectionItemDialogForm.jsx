import { useState, useId, useRef } from 'react';
import CenteredDialog from '../../components/CenteredDialog';
import FormFooter from '../../components/FormFooter';
import BulletListEditor from '../../components/BulletListEditor';
import DateField, { compareDateValues } from '../../components/DateField';
import ConfirmDialog from '../../components/ConfirmDialog';
import { validateOptionalWebLink } from '../../utils/linkUtils';

export function resolveCollectionKind(col) {
  if (!col) return 'entries';
  if (col.templateType === 'simple' || col.style === 'simple') return 'simple';
  if (col.slug === 'certifications' || /certif/i.test(col.name || '')) return 'certification';
  if (col.slug === 'achievements' || /achieve/i.test(col.name || '')) return 'achievement';
  return 'entries';
}

/**
 * Shared centered dialog form for Certifications, Achievements,
 * custom Entries collections, and Simple list collections.
 */
export default function CollectionItemDialogForm({
  open,
  mode = 'create',
  context = 'resume', // 'resume' | 'library'
  collection = null,
  isLibraryItem = false,
  initialValues = null,
  isSubmitting = false,
  onSubmit,
  onClose,
}) {
  const formId = useId();
  const isEdit = mode === 'edit';
  const kind = resolveCollectionKind(collection);

  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialValues?.subtitle ?? '');
  const [link, setLink] = useState(initialValues?.link ?? '');
  const [startDate, setStartDate] = useState(initialValues?.startDate ?? '');
  const [endDate, setEndDate] = useState(initialValues?.endDate ?? '');
  const [noExpiry, setNoExpiry] = useState(() =>
    kind === 'certification' ? !(initialValues?.endDate || '').trim() : false
  );
  const [bullets, setBullets] = useState(() =>
    Array.isArray(initialValues?.bullets) && initialValues.bullets.length > 0
      ? initialValues.bullets.map((b, i) => ({
          id: `b_${i}_${Math.random().toString(36).slice(2, 6)}`,
          text: typeof b === 'string' ? b : b?.text || '',
        }))
      : []
  );

  // Simple list fields
  const [text, setText] = useState(initialValues?.text ?? '');
  const [simpleDate, setSimpleDate] = useState(initialValues?.date ?? '');

  const [saveToLibrary, setSaveToLibrary] = useState(true);
  const [errors, setErrors] = useState({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const titleRef = useRef(null);
  const linkRef = useRef(null);

  const hasLegacyAchievementEndDate =
    kind === 'achievement' && Boolean((initialValues?.endDate || '').trim());

  const isDirty = () => {
    if (kind === 'simple') {
      return (
        text !== (initialValues?.text ?? '') ||
        simpleDate !== (initialValues?.date ?? '')
      );
    }
    const baseBullets = Array.isArray(initialValues?.bullets)
      ? initialValues.bullets.map((b) => (typeof b === 'string' ? b : b?.text || ''))
      : [];
    const currentBullets = bullets.map((b) => b.text);
    return (
      title !== (initialValues?.title ?? '') ||
      subtitle !== (initialValues?.subtitle ?? '') ||
      link !== (initialValues?.link ?? '') ||
      startDate !== (initialValues?.startDate ?? '') ||
      endDate !== (initialValues?.endDate ?? '') ||
      JSON.stringify(currentBullets) !== JSON.stringify(baseBullets)
    );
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
    const nextErrors = {};

    if (kind === 'simple') {
      const trimmedText = text.trim();
      if (!trimmedText) {
        nextErrors.text = 'Enter an item';
        setErrors(nextErrors);
        titleRef.current?.focus();
        return;
      }
      onSubmit?.(
        { text: trimmedText, date: simpleDate.trim() },
        { saveToLibrary }
      );
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Enter a title';
    }

    const linkCheck = validateOptionalWebLink(link);
    if (!linkCheck.valid) {
      nextErrors.link = linkCheck.error;
    }

    const effectiveEndDate =
      kind === 'certification' && noExpiry ? '' : endDate.trim();

    if (
      kind === 'certification' &&
      !noExpiry &&
      startDate.trim() &&
      effectiveEndDate &&
      compareDateValues(startDate.trim(), effectiveEndDate) > 0
    ) {
      nextErrors.endDate = 'Expiry date is before issued date';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.title) titleRef.current?.focus();
      else if (nextErrors.link) linkRef.current?.focus();
      return;
    }

    const cleanedBullets = bullets.map((b) => b.text.trim()).filter(Boolean);
    onSubmit?.(
      {
        title: trimmedTitle,
        subtitle: subtitle.trim(),
        link: linkCheck.value,
        startDate: startDate.trim(),
        endDate: effectiveEndDate,
        bullets: cleanedBullets,
      },
      { saveToLibrary }
    );
  };

  const dialogTitle =
    kind === 'certification'
      ? isEdit
        ? 'Edit certification'
        : 'New certification'
      : kind === 'achievement'
      ? isEdit
        ? 'Edit achievement'
        : 'New achievement'
      : kind === 'simple'
      ? isEdit
        ? 'Edit item'
        : 'New item'
      : isEdit
      ? 'Edit entry'
      : 'New entry';

  const primaryLabel = isEdit
    ? 'Save changes'
    : context === 'library'
    ? kind === 'certification'
      ? 'Add certification'
      : kind === 'achievement'
      ? 'Add achievement'
      : 'Add entry'
    : 'Add to resume';

  return (
    <>
      <CenteredDialog
        open={open}
        title={dialogTitle}
        size={kind === 'simple' ? 'sm' : 'md'}
        onClose={requestClose}
        footer={
          <FormFooter
            showSaveToLibrary={context === 'resume' && !isEdit}
            saveToLibrary={saveToLibrary}
            onToggleSaveToLibrary={setSaveToLibrary}
            onCancel={requestClose}
            primaryLabel={primaryLabel}
            isSubmitting={isSubmitting}
            formId={formId}
          />
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
          {context === 'resume' && isEdit && isLibraryItem && (
            <p className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-500">
              Changes update your library and every resume that uses this.
            </p>
          )}

          {kind === 'simple' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Item <span className="text-red-500">*</span>
                </label>
                <input
                  ref={titleRef}
                  type="text"
                  maxLength={200}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    if (errors.text) setErrors((p) => ({ ...p, text: '' }));
                  }}
                  placeholder="Enter item"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                {errors.text && <p className="mt-1 text-[11px] text-red-600">{errors.text}</p>}
              </div>
              <DateField
                label="Date (optional)"
                value={simpleDate}
                onChange={setSimpleDate}
              />
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  ref={titleRef}
                  type="text"
                  maxLength={kind === 'certification' ? 120 : 160}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errors.title) setErrors((p) => ({ ...p, title: '' }));
                  }}
                  placeholder={
                    kind === 'certification'
                      ? 'Enter certification name'
                      : 'Enter title'
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                {errors.title && <p className="mt-1 text-[11px] text-red-600">{errors.title}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  {kind === 'certification'
                    ? 'Issuer'
                    : kind === 'achievement'
                    ? 'Event or organization'
                    : 'Subtitle'}
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder={
                    kind === 'certification'
                      ? 'Enter issuing organization'
                      : kind === 'achievement'
                      ? 'Enter event or organization'
                      : 'Enter subtitle'
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  {kind === 'certification' ? 'Credential link' : 'Link'}
                </label>
                <input
                  ref={linkRef}
                  type="text"
                  maxLength={300}
                  value={link}
                  onChange={(e) => {
                    setLink(e.target.value);
                    if (errors.link) setErrors((p) => ({ ...p, link: '' }));
                  }}
                  placeholder={
                    kind === 'certification' ? 'Enter credential link' : 'Enter link'
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                {errors.link && <p className="mt-1 text-[11px] text-red-600">{errors.link}</p>}
              </div>

              {kind === 'certification' && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-800">Dates (optional)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <DateField
                      label="Issued date"
                      value={startDate}
                      onChange={(val) => {
                        setStartDate(val);
                        if (errors.endDate) setErrors((p) => ({ ...p, endDate: '' }));
                      }}
                    />
                    <DateField
                      label="Expiry date"
                      value={noExpiry ? '' : endDate}
                      disabled={noExpiry}
                      onChange={(val) => {
                        setEndDate(val);
                        if (errors.endDate) setErrors((p) => ({ ...p, endDate: '' }));
                      }}
                      error={errors.endDate}
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noExpiry}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setNoExpiry(checked);
                        if (checked) {
                          setEndDate('');
                          if (errors.endDate) setErrors((p) => ({ ...p, endDate: '' }));
                        }
                      }}
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    No expiry
                  </label>
                </div>
              )}

              {kind === 'achievement' && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-800">Date (optional)</div>
                  <DateField
                    label="Date"
                    value={startDate}
                    onChange={setStartDate}
                  />
                  {hasLegacyAchievementEndDate && (
                    <DateField
                      label="End date (optional)"
                      value={endDate}
                      onChange={setEndDate}
                    />
                  )}
                </div>
              )}

              {kind === 'entries' && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-800">Dates (optional)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <DateField
                      label="Start date"
                      value={startDate}
                      onChange={setStartDate}
                    />
                    <DateField
                      label="End date"
                      value={endDate}
                      onChange={setEndDate}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Details (optional)
                </label>
                <BulletListEditor
                  bullets={bullets}
                  onChange={setBullets}
                  placeholder="Add a detail"
                />
              </div>
            </>
          )}
        </form>
      </CenteredDialog>

      <ConfirmDialog
        isOpen={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Discard changes?"
        message="You have unsaved changes in this form. Are you sure you want to close?"
        confirmLabel="Discard"
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose?.();
        }}
      />
    </>
  );
}
