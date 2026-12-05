import { useState, useId, useRef } from 'react';
import CenteredDialog from '../../components/CenteredDialog';
import FormFooter from '../../components/FormFooter';
import ChipInput from '../../components/ChipInput';
import BulletListEditor from '../../components/BulletListEditor';
import DateField from '../../components/DateField';
import ConfirmDialog from '../../components/ConfirmDialog';
import { validateOptionalWebLink, resolveProjectLinks } from '../../utils/linkUtils';

/**
 * Shared centered dialog form for creating/editing a Project
 * in both the Library and the Resume editor.
 */
export default function ProjectDialogForm({
  open,
  mode = 'create',
  context = 'resume', // 'resume' | 'library'
  isLibraryItem = false,
  initialValues = null,
  isSubmitting = false,
  onSubmit,
  onClose,
}) {
  const formId = useId();
  const isEdit = mode === 'edit';
  const resolvedLinks = resolveProjectLinks(initialValues);

  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [techStack, setTechStack] = useState(
    Array.isArray(initialValues?.techStack)
      ? initialValues.techStack
      : typeof initialValues?.techStack === 'string' && initialValues.techStack.trim()
      ? initialValues.techStack.split(',').map((s) => s.trim()).filter(Boolean)
      : []
  );
  const [techInput, setTechInput] = useState('');
  const [githubLink, setGithubLink] = useState(resolvedLinks.githubLink);
  const [liveLink, setLiveLink] = useState(resolvedLinks.liveLink);
  const [startDate, setStartDate] = useState(initialValues?.startDate ?? '');
  const [endDate, setEndDate] = useState(initialValues?.endDate ?? '');
  const [bullets, setBullets] = useState(() =>
    Array.isArray(initialValues?.bullets) && initialValues.bullets.length > 0
      ? initialValues.bullets.map((b, i) => ({
          id: `b_${i}_${Math.random().toString(36).slice(2, 6)}`,
          text: typeof b === 'string' ? b : b?.text || '',
        }))
      : []
  );
  const [saveToLibrary, setSaveToLibrary] = useState(true);

  const [errors, setErrors] = useState({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const titleRef = useRef(null);
  const githubRef = useRef(null);
  const liveRef = useRef(null);

  const isDirty = () => {
    const baseTitle = initialValues?.title ?? '';
    const baseDesc = initialValues?.description ?? '';
    const baseStart = initialValues?.startDate ?? '';
    const baseEnd = initialValues?.endDate ?? '';
    const baseTech = Array.isArray(initialValues?.techStack) ? initialValues.techStack : [];
    const baseBullets = Array.isArray(initialValues?.bullets)
      ? initialValues.bullets.map((b) => (typeof b === 'string' ? b : b?.text || ''))
      : [];
    const currentBullets = bullets.map((b) => b.text);
    return (
      title !== baseTitle ||
      description !== baseDesc ||
      techInput.trim() !== '' ||
      githubLink !== resolvedLinks.githubLink ||
      liveLink !== resolvedLinks.liveLink ||
      startDate !== baseStart ||
      endDate !== baseEnd ||
      JSON.stringify(techStack) !== JSON.stringify(baseTech) ||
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

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Enter project name';
    }

    const ghCheck = validateOptionalWebLink(githubLink);
    if (!ghCheck.valid) {
      nextErrors.githubLink = ghCheck.error;
    }

    const liveCheck = validateOptionalWebLink(liveLink);
    if (!liveCheck.valid) {
      nextErrors.liveLink = liveCheck.error;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.title) titleRef.current?.focus();
      else if (nextErrors.githubLink) githubRef.current?.focus();
      else if (nextErrors.liveLink) liveRef.current?.focus();
      return;
    }

    const pendingTech = techInput.trim();
    const finalTechStack = pendingTech ? [...techStack, pendingTech] : techStack;
    const cleanedBullets = bullets.map((b) => b.text.trim()).filter(Boolean);

    const payload = {
      title: trimmedTitle,
      description: description.trim(),
      techStack: finalTechStack,
      githubLink: ghCheck.value,
      liveLink: liveCheck.value,
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      bullets: cleanedBullets,
    };

    onSubmit?.(payload, { saveToLibrary });
  };

  const primaryLabel = isEdit
    ? 'Save changes'
    : context === 'library'
    ? 'Add project'
    : 'Add to resume';

  return (
    <>
      <CenteredDialog
        open={open}
        title={isEdit ? 'Edit project' : 'New project'}
        size="md"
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

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              ref={titleRef}
              type="text"
              maxLength={150}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((p) => ({ ...p, title: '' }));
              }}
              placeholder="Enter project name"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            {errors.title && <p className="mt-1 text-[11px] text-red-600">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the project in one or two lines"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Tech stack
            </label>
            <ChipInput
              chips={techStack}
              onChange={setTechStack}
              inputValue={techInput}
              onInputChange={setTechInput}
              placeholder="Type a technology, press Enter"
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-800">Links (optional)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  GitHub link
                </label>
                <input
                  ref={githubRef}
                  type="text"
                  maxLength={300}
                  value={githubLink}
                  onChange={(e) => {
                    setGithubLink(e.target.value);
                    if (errors.githubLink) setErrors((p) => ({ ...p, githubLink: '' }));
                  }}
                  placeholder="Enter GitHub link"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                {errors.githubLink && (
                  <p className="mt-1 text-[11px] text-red-600">{errors.githubLink}</p>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Live link
                </label>
                <input
                  ref={liveRef}
                  type="text"
                  maxLength={300}
                  value={liveLink}
                  onChange={(e) => {
                    setLiveLink(e.target.value);
                    if (errors.liveLink) setErrors((p) => ({ ...p, liveLink: '' }));
                  }}
                  placeholder="Enter live link"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                {errors.liveLink && (
                  <p className="mt-1 text-[11px] text-red-600">{errors.liveLink}</p>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              What you did
            </label>
            <BulletListEditor
              bullets={bullets}
              onChange={setBullets}
              placeholder="Describe what you built or improved"
            />
          </div>

          <div className="space-y-1.5">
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
