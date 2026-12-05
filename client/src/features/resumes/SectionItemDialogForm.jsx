import { useState, useId } from 'react';
import CenteredDialog from '../../components/CenteredDialog';
import FormFooter from '../../components/FormFooter';
import ChipInput from '../../components/ChipInput';
import BulletListEditor from '../../components/BulletListEditor';
import DateField, { compareDateValues } from '../../components/DateField';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProjectDialogForm from './ProjectDialogForm';
import CollectionItemDialogForm from './CollectionItemDialogForm';

const SUBTITLES = {
  experience: 'Add a job to this resume.',
  projects: 'Add a project to this resume.',
  education: 'Add education to this resume.',
  certifications: 'Add a certification to this resume.',
};

/**
 * Centered dialog form for Experience, Projects, Education, and Certifications.
 * Uses small gray section labels and thin divider lines (no cards inside cards).
 */
export default function SectionItemDialogForm({
  open,
  title,
  mode = 'create',
  sectionType,
  collection = null,
  initialValues = {},
  showSaveToLibrary = true,
  defaultSaveToLibrary = true,
  isLibraryItem = false,
  isSubmitting = false,
  onSubmit,
  onClose,
}) {
  if (sectionType === 'projects') {
    return (
      <ProjectDialogForm
        open={open}
        mode={mode}
        context="resume"
        isLibraryItem={isLibraryItem}
        initialValues={initialValues}
        isSubmitting={isSubmitting}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    );
  }
  if (sectionType === 'collection') {
    return (
      <CollectionItemDialogForm
        open={open}
        mode={mode}
        context="resume"
        collection={collection}
        isLibraryItem={isLibraryItem}
        initialValues={initialValues}
        isSubmitting={isSubmitting}
        onSubmit={onSubmit}
        onClose={onClose}
      />
    );
  }
  const formId = useId();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saveToLibrary, setSaveToLibrary] = useState(defaultSaveToLibrary);
  const [errors, setErrors] = useState({});

  // Shared fields across types
  const [role, setRole] = useState(initialValues.role || '');
  const [company, setCompany] = useState(initialValues.company || '');
  const [location, setLocation] = useState(initialValues.location || '');

  const [projTitle, setProjTitle] = useState(initialValues.title || '');
  const [subtitle, setSubtitle] = useState(initialValues.subtitle || initialValues.description || '');
  const [link, setLink] = useState(initialValues.link || '');
  const [techStack, setTechStack] = useState(
    Array.isArray(initialValues.techStack) ? initialValues.techStack : []
  );
  const [techInput, setTechInput] = useState('');

  const [institution, setInstitution] = useState(initialValues.institution || '');
  const [degree, setDegree] = useState(initialValues.degree || '');
  const [fieldOfStudy, setFieldOfStudy] = useState(initialValues.fieldOfStudy || '');
  const [gpa, setGpa] = useState(initialValues.gpa || '');

  const [issuer, setIssuer] = useState(initialValues.issuer || '');

  const [startDate, setStartDate] = useState(initialValues.startDate || '');
  const [endDate, setEndDate] = useState(initialValues.isCurrent ? '' : initialValues.endDate || '');
  const [isCurrent, setIsCurrent] = useState(Boolean(initialValues.isCurrent));
  const [noExpiry, setNoExpiry] = useState(
    sectionType === 'certifications' ? !initialValues.endDate : false
  );

  const [bullets, setBullets] = useState(() => {
    const raw =
      Array.isArray(initialValues.bullets) && initialValues.bullets.length > 0
        ? initialValues.bullets
        : [''];
    return raw.map((text, idx) => ({ id: `b_${Date.now()}_${idx}`, text: text || '' }));
  });

  const isDirty = () => {
    if (mode === 'create') {
      return Boolean(
        role.trim() ||
          company.trim() ||
          location.trim() ||
          projTitle.trim() ||
          subtitle.trim() ||
          link.trim() ||
          techStack.length > 0 ||
          techInput.trim() ||
          institution.trim() ||
          degree.trim() ||
          fieldOfStudy.trim() ||
          gpa.trim() ||
          issuer.trim() ||
          startDate ||
          endDate ||
          bullets.some((b) => b.text.trim())
      );
    }
    return false;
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

    if (sectionType === 'experience') {
      if (!role.trim()) nextErrors.role = 'Enter role';
      if (!company.trim()) nextErrors.company = 'Enter company name';
    } else if (sectionType === 'projects') {
      if (!projTitle.trim()) nextErrors.title = 'Enter project name';
    } else if (sectionType === 'certifications') {
      if (!projTitle.trim()) nextErrors.title = 'Enter certification name';
    } else if (sectionType === 'education') {
      if (!institution.trim()) nextErrors.institution = 'Enter school or university name';
    }

    const effectiveEnd =
      sectionType === 'certifications'
        ? noExpiry
          ? ''
          : endDate
        : isCurrent
          ? ''
          : endDate;

    if (startDate && effectiveEnd && compareDateValues(startDate, effectiveEnd) > 0) {
      nextErrors.endDate = 'End date is before start date';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    const cleanBullets = bullets.map((b) => b.text.trim()).filter(Boolean);

    if (sectionType === 'experience') {
      onSubmit?.(
        {
          role: role.trim(),
          company: company.trim(),
          location: location.trim(),
          startDate,
          endDate: isCurrent ? '' : endDate,
          isCurrent,
          bullets: cleanBullets,
        },
        { saveToLibrary }
      );
    } else if (sectionType === 'projects') {
      const pendingTech = techInput.trim();
      const finalTech = pendingTech
        ? [...techStack, pendingTech]
        : techStack;
      onSubmit?.(
        {
          title: projTitle.trim(),
          subtitle: subtitle.trim(),
          link: link.trim(),
          techStack: finalTech,
          startDate,
          endDate,
          bullets: cleanBullets,
        },
        { saveToLibrary }
      );
    } else if (sectionType === 'education') {
      onSubmit?.(
        {
          institution: institution.trim(),
          degree: degree.trim(),
          fieldOfStudy: fieldOfStudy.trim(),
          gpa: gpa.trim(),
          startDate,
          endDate: isCurrent ? '' : endDate,
          isCurrent,
        },
        { saveToLibrary }
      );
    } else if (sectionType === 'certifications') {
      onSubmit?.(
        {
          title: projTitle.trim(),
          issuer: issuer.trim(),
          link: link.trim(),
          startDate,
          endDate: noExpiry ? '' : endDate,
          bullets: cleanBullets,
        },
        { saveToLibrary }
      );
    }
  };

  const nonEmptyBullets = bullets.filter((b) => b.text.trim()).length;
  const dialogSize =
    sectionType === 'experience' || sectionType === 'projects' ? 'md' : 'sm';

  return (
    <>
      <CenteredDialog
        open={open}
        title={title}
        subtitle={mode === 'create' ? SUBTITLES[sectionType] : undefined}
        size={dialogSize}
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
        <form id={formId} onSubmit={handleSubmit} className="space-y-4">
          {mode === 'edit' && isLibraryItem && (
            <p className="text-[11px] text-slate-500">
              Changes update your library and every resume that uses this.
            </p>
          )}

          {sectionType === 'experience' && (
            <>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Role <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => {
                      setRole(e.target.value);
                      if (errors.role) setErrors({ ...errors, role: undefined });
                    }}
                    placeholder="Enter role"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  {errors.role && <p className="mt-1 text-[11px] text-red-600">{errors.role}</p>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Company <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => {
                        setCompany(e.target.value);
                        if (errors.company) setErrors({ ...errors, company: undefined });
                      }}
                      placeholder="Enter company name"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                    {errors.company && (
                      <p className="mt-1 text-[11px] text-red-600">{errors.company}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Enter location"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="text-[11px] font-medium text-slate-500">Dates</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <DateField label="Start date" value={startDate} onChange={setStartDate} />
                  <DateField
                    label="End date"
                    value={isCurrent ? '' : endDate}
                    onChange={setEndDate}
                    disabled={isCurrent}
                    error={errors.endDate}
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCurrent}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsCurrent(checked);
                      if (checked) setEndDate('');
                    }}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  I work here now
                </label>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="text-[11px] font-medium text-slate-500">
                  What you did · {nonEmptyBullets} {nonEmptyBullets === 1 ? 'bullet' : 'bullets'}
                </div>
                <BulletListEditor bullets={bullets} onChange={setBullets} placeholder="Describe what you did" />
              </div>
            </>
          )}

          {sectionType === 'projects' && (
            <>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={projTitle}
                    onChange={(e) => {
                      setProjTitle(e.target.value);
                      if (errors.title) setErrors({ ...errors, title: undefined });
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
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Describe the project in one or two lines"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none resize-y"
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
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Link
                  </label>
                  <input
                    type="text"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="Enter project link"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="text-[11px] font-medium text-slate-500">Dates (optional)</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <DateField label="Start date" value={startDate} onChange={setStartDate} />
                  <DateField
                    label="End date"
                    value={endDate}
                    onChange={setEndDate}
                    error={errors.endDate}
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="text-[11px] font-medium text-slate-500">What you did</div>
                <BulletListEditor bullets={bullets} onChange={setBullets} placeholder="Describe what you built or improved" />
              </div>
            </>
          )}

          {sectionType === 'education' && (
            <>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Institution <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => {
                      setInstitution(e.target.value);
                      if (errors.institution) setErrors({ ...errors, institution: undefined });
                    }}
                    placeholder="Enter school or university name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  {errors.institution && (
                    <p className="mt-1 text-[11px] text-red-600">{errors.institution}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Degree
                    </label>
                    <input
                      type="text"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      placeholder="Enter degree"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Field of study
                    </label>
                    <input
                      type="text"
                      value={fieldOfStudy}
                      onChange={(e) => setFieldOfStudy(e.target.value)}
                      placeholder="Enter field of study"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="text-[11px] font-medium text-slate-500">Dates and grade</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <DateField label="Start date" value={startDate} onChange={setStartDate} yearOnly />
                  <DateField
                    label="End date"
                    value={isCurrent ? '' : endDate}
                    onChange={setEndDate}
                    disabled={isCurrent}
                    yearOnly
                    error={errors.endDate}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Grade or GPA (optional)
                  </label>
                  <input
                    type="text"
                    value={gpa}
                    onChange={(e) => setGpa(e.target.value)}
                    placeholder="Enter grade or GPA"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCurrent}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsCurrent(checked);
                      if (checked) setEndDate('');
                    }}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  Still studying here
                </label>
              </div>
            </>
          )}

          {sectionType === 'certifications' && (
            <>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={projTitle}
                    onChange={(e) => {
                      setProjTitle(e.target.value);
                      if (errors.title) setErrors({ ...errors, title: undefined });
                    }}
                    placeholder="Enter certification name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  {errors.title && <p className="mt-1 text-[11px] text-red-600">{errors.title}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Issuer
                  </label>
                  <input
                    type="text"
                    value={issuer}
                    onChange={(e) => setIssuer(e.target.value)}
                    placeholder="Enter issuing organization"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Link (optional)
                  </label>
                  <input
                    type="text"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="Enter credential link"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2.5">
                <div className="text-[11px] font-medium text-slate-500">Dates</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <DateField label="Issued" value={startDate} onChange={setStartDate} />
                  <DateField
                    label="Expires"
                    value={noExpiry ? '' : endDate}
                    onChange={setEndDate}
                    disabled={noExpiry}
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
                      if (checked) setEndDate('');
                    }}
                    className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  No expiry
                </label>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="text-[11px] font-medium text-slate-500">Details (optional)</div>
                <BulletListEditor bullets={bullets} onChange={setBullets} placeholder="Add a detail" />
              </div>
            </>
          )}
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
