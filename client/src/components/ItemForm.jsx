import { useState, useEffect, useMemo } from 'react';
import { X, Plus } from 'lucide-react';
import { SECTION_ITEM_FIELDS, resolveFieldConfigKey } from '../features/resumes/itemFieldsConfig';
import DateField from './DateField';

function normalizeInitialValue(field, raw) {
  if (field.type === 'chips' || field.type === 'bullets') {
    return Array.isArray(raw) ? raw.map((v) => String(v ?? '')) : [];
  }
  return raw != null ? String(raw) : '';
}

function valuesEqual(a, b, type) {
  if (type === 'chips' || type === 'bullets') {
    const arrA = Array.isArray(a) ? a : [];
    const arrB = Array.isArray(b) ? b : [];
    if (arrA.length !== arrB.length) return false;
    return arrA.every((v, i) => v === arrB[i]);
  }
  return (a ?? '') === (b ?? '');
}

/**
 * Shared config-driven item form supporting "create", "edit", and "override" modes.
 */
export default function ItemForm({
  mode = 'create',
  sectionType,
  collectionItemType,
  initialValues = {},
  onSubmit,
  onCancel,
  submitLabel,
  showSaveToLibrary = false,
  defaultSaveToLibrary = true,
  isSubmitting = false,
}) {
  const configKey = resolveFieldConfigKey(sectionType, collectionItemType);
  const fields = useMemo(() => SECTION_ITEM_FIELDS[configKey] || [], [configKey]);

  const [values, setValues] = useState(() => {
    const init = {};
    for (const f of fields) {
      init[f.name] = normalizeInitialValue(f, initialValues?.[f.name]);
    }
    return init;
  });

  const [chipDrafts, setChipDrafts] = useState({});
  const [errors, setErrors] = useState({});
  const [saveToLibrary, setSaveToLibrary] = useState(defaultSaveToLibrary);

  useEffect(() => {
    const init = {};
    for (const f of fields) {
      init[f.name] = normalizeInitialValue(f, initialValues?.[f.name]);
    }
    setValues(init);
    setChipDrafts({});
    setErrors({});
    setSaveToLibrary(defaultSaveToLibrary);
  }, [fields, initialValues, defaultSaveToLibrary, mode]);

  const handleChange = (name, val) => {
    setValues((prev) => ({ ...prev, [name]: val }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleAddChip = (fieldName, maxLength) => {
    const draft = (chipDrafts[fieldName] || '').trim();
    if (!draft) return;
    if (maxLength && draft.length > maxLength) {
      setErrors((prev) => ({ ...prev, [fieldName]: `Max ${maxLength} characters per item` }));
      return;
    }
    const current = Array.isArray(values[fieldName]) ? values[fieldName] : [];
    if (!current.includes(draft)) {
      handleChange(fieldName, [...current, draft]);
    }
    setChipDrafts((prev) => ({ ...prev, [fieldName]: '' }));
  };

  const handleRemoveChip = (fieldName, idx) => {
    const current = Array.isArray(values[fieldName]) ? values[fieldName] : [];
    handleChange(
      fieldName,
      current.filter((_, i) => i !== idx)
    );
  };

  const handleBulletChange = (fieldName, idx, val) => {
    const current = Array.isArray(values[fieldName]) ? [...values[fieldName]] : [];
    current[idx] = val;
    handleChange(fieldName, current);
  };

  const handleAddBullet = (fieldName) => {
    const current = Array.isArray(values[fieldName]) ? values[fieldName] : [];
    handleChange(fieldName, [...current, '']);
  };

  const handleRemoveBullet = (fieldName, idx) => {
    const current = Array.isArray(values[fieldName]) ? values[fieldName] : [];
    handleChange(
      fieldName,
      current.filter((_, i) => i !== idx)
    );
  };

  const validate = () => {
    const nextErrors = {};
    for (const f of fields) {
      const val = values[f.name];
      if (f.type === 'chips' || f.type === 'bullets') {
        const arr = Array.isArray(val) ? val.map((s) => s.trim()).filter(Boolean) : [];
        if (f.required && arr.length === 0) {
          nextErrors[f.name] = `${f.label} is required`;
        } else if (f.maxLength && arr.some((s) => s.length > f.maxLength)) {
          nextErrors[f.name] = `Each item must be at most ${f.maxLength} characters`;
        }
      } else {
        const str = typeof val === 'string' ? val.trim() : '';
        if (f.required && !str) {
          nextErrors[f.name] = `${f.label} is required`;
        } else if (f.maxLength && str.length > f.maxLength) {
          nextErrors[f.name] = `Must be at most ${f.maxLength} characters`;
        }
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const cleaned = {};
    for (const f of fields) {
      const val = values[f.name];
      if (f.type === 'chips' || f.type === 'bullets') {
        cleaned[f.name] = (Array.isArray(val) ? val : []).map((s) => s.trim()).filter(Boolean);
      } else {
        cleaned[f.name] = typeof val === 'string' ? val.trim() : '';
      }
    }

    if (mode === 'override') {
      const changed = {};
      for (const f of fields) {
        const orig = normalizeInitialValue(f, initialValues?.[f.name]);
        const origCleaned =
          f.type === 'chips' || f.type === 'bullets'
            ? orig.map((s) => s.trim()).filter(Boolean)
            : orig.trim();
        if (!valuesEqual(cleaned[f.name], origCleaned, f.type)) {
          changed[f.name] = cleaned[f.name];
        }
      }
      onSubmit(changed, { saveToLibrary: false });
      return;
    }

    onSubmit(cleaned, { saveToLibrary });
  };

  const resolvedSubmitLabel =
    submitLabel ||
    (mode === 'override'
      ? 'Save for this resume'
      : mode === 'edit'
      ? 'Save changes'
      : 'Add to resume');

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {fields.map((field) => {
        const val = values[field.name];
        const err = errors[field.name];
        const inputId = `item-form-${field.name}`;

        return (
          <div key={field.name} className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor={inputId} className="block text-xs font-medium text-slate-700">
                {field.label}
                {field.required && <span className="text-rose-500 ml-0.5" aria-hidden="true">*</span>}
              </label>
              {field.showCounter && field.maxLength && (
                <span
                  className={`text-[11px] ${
                    (val?.length || 0) > field.maxLength ? 'text-rose-600 font-medium' : 'text-slate-400'
                  }`}
                >
                  {val?.length || 0}/{field.maxLength}
                </span>
              )}
            </div>

            {field.type === 'text' && (field.name === 'startDate' || field.name === 'endDate' || field.name === 'date') && (
              <DateField
                value={val || ''}
                onChange={(nextVal) => handleChange(field.name, nextVal)}
                error={err}
              />
            )}

            {field.type === 'text' && field.name !== 'startDate' && field.name !== 'endDate' && field.name !== 'date' && (
              <input
                id={inputId}
                type="text"
                value={val || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                placeholder={field.placeholder}
                aria-invalid={Boolean(err)}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  err ? 'border-rose-400' : 'border-slate-200'
                }`}
              />
            )}

            {field.type === 'textarea' && (
              <textarea
                id={inputId}
                rows={4}
                value={val || ''}
                onChange={(e) => handleChange(field.name, e.target.value)}
                placeholder={field.placeholder}
                aria-invalid={Boolean(err)}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  err ? 'border-rose-400' : 'border-slate-200'
                }`}
              />
            )}

            {field.type === 'endDateOrPresent' && (
              <div className="space-y-1.5">
                <DateField
                  value={val === 'Present' ? '' : val || ''}
                  disabled={val === 'Present'}
                  onChange={(nextVal) => handleChange(field.name, nextVal)}
                  error={err}
                />
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={val === 'Present'}
                    onChange={(e) => handleChange(field.name, e.target.checked ? 'Present' : '')}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Currently working here (Present)
                </label>
              </div>
            )}

            {field.type === 'chips' && (
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <input
                    id={inputId}
                    type="text"
                    value={chipDrafts[field.name] || ''}
                    onChange={(e) =>
                      setChipDrafts((prev) => ({ ...prev, [field.name]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChip(field.name, field.maxLength);
                      }
                    }}
                    placeholder={field.placeholder}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddChip(field.name, field.maxLength)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Add
                  </button>
                </div>
                {Array.isArray(val) && val.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {val.map((chip, idx) => (
                      <span
                        key={`${chip}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {chip}
                        <button
                          type="button"
                          onClick={() => handleRemoveChip(field.name, idx)}
                          aria-label={`Remove ${chip}`}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {field.type === 'bullets' && (
              <div className="space-y-2">
                {(Array.isArray(val) ? val : []).map((bullet, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <input
                      type="text"
                      value={bullet}
                      onChange={(e) => handleBulletChange(field.name, idx, e.target.value)}
                      placeholder={field.placeholder}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveBullet(field.name, idx)}
                      aria-label="Remove bullet"
                      className="mt-1.5 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => handleAddBullet(field.name)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add bullet
                </button>
              </div>
            )}

            {err && (
              <p className="text-xs text-rose-600" role="alert">
                {err}
              </p>
            )}
          </div>
        );
      })}

      {mode === 'create' && showSaveToLibrary && (
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={saveToLibrary}
            onChange={(e) => setSaveToLibrary(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Also save to my Library
        </label>
      )}

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : resolvedSubmitLabel}
        </button>
      </div>
    </form>
  );
}
