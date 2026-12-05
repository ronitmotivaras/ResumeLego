import { useState, useRef, useEffect } from 'react';
import { Plus, X } from 'lucide-react';
import SortableList from '../../components/SortableList';
import DragHandle from '../../components/DragHandle';
import Button from '../../components/Button';
import ConfirmDialog from '../../components/ConfirmDialog';

/**
 * 3-card form for creating or editing an Experience entry inside ItemFormDrawer.
 */
export default function ExperienceCardForm({
  mode = 'create',
  initialValues = {},
  showSaveToLibrary = true,
  defaultSaveToLibrary = true,
  isLibraryItem = false,
  isSubmitting = false,
  onSubmit,
  onCancel,
}) {
  const [role, setRole] = useState(initialValues.role || '');
  const [company, setCompany] = useState(initialValues.company || '');
  const [location, setLocation] = useState(initialValues.location || '');
  const [startDate, setStartDate] = useState(initialValues.startDate || '');
  const [endDate, setEndDate] = useState(initialValues.isCurrent ? '' : initialValues.endDate || '');
  const [isCurrent, setIsCurrent] = useState(Boolean(initialValues.isCurrent));
  const [bullets, setBullets] = useState(() => {
    const raw = Array.isArray(initialValues.bullets) && initialValues.bullets.length > 0
      ? initialValues.bullets
      : [''];
    return raw.map((text, idx) => ({ id: `b_${Date.now()}_${idx}`, text: text || '' }));
  });
  const [saveToLibrary, setSaveToLibrary] = useState(defaultSaveToLibrary);
  const [errors, setErrors] = useState({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const bulletInputRefs = useRef({});
  const pendingFocusId = useRef(null);

  useEffect(() => {
    if (pendingFocusId.current && bulletInputRefs.current[pendingFocusId.current]) {
      bulletInputRefs.current[pendingFocusId.current].focus();
      pendingFocusId.current = null;
    }
  }, [bullets]);

  const isDirty = () => {
    if (mode === 'create') {
      return Boolean(
        role.trim() ||
          company.trim() ||
          location.trim() ||
          startDate.trim() ||
          endDate.trim() ||
          isCurrent ||
          bullets.some((b) => b.text.trim())
      );
    }
    return (
      role !== (initialValues.role || '') ||
      company !== (initialValues.company || '') ||
      location !== (initialValues.location || '') ||
      startDate !== (initialValues.startDate || '') ||
      endDate !== (initialValues.isCurrent ? '' : initialValues.endDate || '') ||
      isCurrent !== Boolean(initialValues.isCurrent)
    );
  };

  const requestClose = () => {
    if (isDirty()) {
      setConfirmDiscard(true);
    } else {
      onCancel?.();
    }
  };

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        requestClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  });

  const nonEmptyBulletCount = bullets.filter((b) => b.text.trim()).length;

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!role.trim()) nextErrors.role = 'Role is required.';
    if (!company.trim()) nextErrors.company = 'Company is required.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    onSubmit?.(
      {
        role: role.trim(),
        company: company.trim(),
        location: location.trim(),
        startDate: startDate.trim(),
        endDate: isCurrent ? '' : endDate.trim(),
        isCurrent,
        bullets: bullets.map((b) => b.text.trim()).filter(Boolean),
      },
      { saveToLibrary }
    );
  };

  const addBulletAfter = (index) => {
    const newId = `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const next = [...bullets];
    next.splice(index + 1, 0, { id: newId, text: '' });
    pendingFocusId.current = newId;
    setBullets(next);
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="flex h-full flex-col bg-slate-50">
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {mode === 'edit' && isLibraryItem && (
            <p className="text-[11px] text-slate-500">
              Changes update your library and every resume that uses this.
            </p>
          )}

          {/* Card 1: About the job */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
            <div className="text-[11px] font-medium text-slate-500">About the job</div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role / Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                autoFocus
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
                <label className="block text-xs font-medium text-slate-700 mb-1">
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
                <label className="block text-xs font-medium text-slate-700 mb-1">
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

          {/* Card 2: Dates */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
            <div className="text-[11px] font-medium text-slate-500">Dates</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Start date
                </label>
                <input
                  type="text"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="Enter start date"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  End date
                </label>
                <input
                  type="text"
                  disabled={isCurrent}
                  value={isCurrent ? '' : endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder={isCurrent ? 'Present' : 'Enter end date'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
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

          {/* Card 3: What you did */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
            <div className="text-[11px] font-medium text-slate-500">
              What you did · {nonEmptyBulletCount}{' '}
              {nonEmptyBulletCount === 1 ? 'bullet' : 'bullets'}
            </div>
            <SortableList
              items={bullets}
              getId={(b) => b.id}
              onReorder={setBullets}
              renderItem={(b, { dragHandleProps }) => {
                const idx = bullets.findIndex((item) => item.id === b.id);
                return (
                  <div className="flex items-center gap-1.5 mb-1.5 last:mb-0">
                    <DragHandle {...dragHandleProps} aria-label="Reorder bullet" />
                    <input
                      ref={(el) => {
                        if (el) bulletInputRefs.current[b.id] = el;
                      }}
                      type="text"
                      value={b.text}
                      onChange={(e) => {
                        const next = [...bullets];
                        next[idx] = { ...b, text: e.target.value };
                        setBullets(next);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addBulletAfter(idx);
                        }
                      }}
                      placeholder="Describe an impact or achievement..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (bullets.length === 1) {
                          setBullets([{ id: b.id, text: '' }]);
                        } else {
                          setBullets(bullets.filter((item) => item.id !== b.id));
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
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-5 py-3 space-y-2.5">
          {showSaveToLibrary && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={saveToLibrary}
                onChange={(e) => setSaveToLibrary(e.target.checked)}
                className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              Also save to your library
            </label>
          )}
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {mode === 'edit' ? 'Save changes' : 'Add to resume'}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        isOpen={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Discard changes?"
        message="You have unsaved text in this form. Are you sure you want to close?"
        confirmLabel="Discard"
        onConfirm={() => {
          setConfirmDiscard(false);
          onCancel?.();
        }}
      />
    </>
  );
}
