import { useEffect, useState, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { profileApi } from '../api/libraryApi';
import Input from './Input';
import Button from './Button';
import ConfirmDialog from './ConfirmDialog';
import SortableList from './SortableList';
import DragHandle from './DragHandle';
import { normalizeLink } from '../utils/linkUtils';

const emptyProfile = {
  fullName: '',
  headline: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  github: '',
  portfolio: '',
  summary: '',
  customFields: [],
};

export default function PersonalDetailsForm({
  onSaved,
  onDirtyChange,
  onCancel,
  submitLabel = 'Save',
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyProfile);
  const [initialForm, setInitialForm] = useState(emptyProfile);

  const { data, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: profileApi.get,
  });

  useEffect(() => {
    if (data) {
      const loaded = {
        fullName: data.fullName || '',
        headline: data.headline || '',
        email: data.email || '',
        phone: data.phone || '',
        location: data.location || '',
        linkedin: data.linkedin || '',
        github: data.github || '',
        portfolio: data.portfolio || '',
        summary: data.summary || '',
        customFields: Array.isArray(data.customFields) ? data.customFields : [],
      };
      setForm(loaded);
      setInitialForm(loaded);
      onDirtyChange?.(false);
    }
  }, [data, onDirtyChange]);

  const mutation = useMutation({
    mutationFn: profileApi.update,
    onSuccess: (updated) => {
      queryClient.setQueryData(['profile'], updated);
      setInitialForm(form);
      onDirtyChange?.(false);
      toast.success('Personal details saved');
      onSaved?.(updated);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to save personal details');
    },
  });

  const handleChange = (field) => (e) => {
    const next = { ...form, [field]: e.target.value };
    setForm(next);
    onDirtyChange?.(JSON.stringify(next) !== JSON.stringify(initialForm));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  if (isLoading) {
    return <div className="text-sm text-slate-500">Loading personal details...</div>;
  }

  const isDirty = JSON.stringify(form) !== JSON.stringify(initialForm);
  const formRef = useRef(null);
  const blocker = useBlocker(isDirty && !onCancel);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (isDirty && !mutation.isPending) {
          formRef.current?.requestSubmit();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDirty, mutation.isPending]);

  return (
    <>
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Full name"
          value={form.fullName}
          onChange={handleChange('fullName')}
          placeholder="Enter full name"
        />
        <div>
          <Input
            label="Headline (optional)"
            value={form.headline}
            onChange={handleChange('headline')}
            placeholder="Enter headline"
            maxLength={100}
          />
          <p className="mt-1 text-xs text-slate-500">
            A short line under your name, for example your job title. Leave it empty if you do not want one.
          </p>
        </div>
        <Input
          label="Phone"
          value={form.phone}
          onChange={handleChange('phone')}
          placeholder="Enter phone number"
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          placeholder="Enter email"
        />
        <Input
          label="Location"
          value={form.location}
          onChange={handleChange('location')}
          placeholder="Enter location"
        />
        <div>
          <Input
            label="LinkedIn"
            value={form.linkedin}
            onChange={handleChange('linkedin')}
            placeholder="Enter username or link"
            error={form.linkedin.trim() ? normalizeLink('linkedin', form.linkedin).error : ''}
          />
          {!form.linkedin.trim() && (
            <p className="mt-1 text-[11px] text-slate-400">Username or full link</p>
          )}
        </div>
        <div>
          <Input
            label="GitHub"
            value={form.github}
            onChange={handleChange('github')}
            placeholder="Enter username or link"
            error={form.github.trim() ? normalizeLink('github', form.github).error : ''}
          />
          {!form.github.trim() && (
            <p className="mt-1 text-[11px] text-slate-400">Username or full link</p>
          )}
        </div>
        <div>
          <Input
            label="Portfolio"
            value={form.portfolio}
            onChange={handleChange('portfolio')}
            placeholder="Enter username or link"
            error={form.portfolio.trim() ? normalizeLink('portfolio', form.portfolio).error : ''}
          />
          {!form.portfolio.trim() && (
            <p className="mt-1 text-[11px] text-slate-400">Full web address</p>
          )}
        </div>
      </div>

      {form.customFields.length > 0 && (
        <div id="other-links-section" className="space-y-2 pt-2 border-t border-slate-100">
          <div className="text-xs font-medium text-slate-500">Other links</div>
          <SortableList
            items={form.customFields.map((cf, idx) => ({
              ...cf,
              _sortId: cf._id || `cf_${idx}`,
              _idx: idx,
            }))}
            getId={(item) => item._sortId}
            onReorder={(reordered) => {
              const next = reordered.map(({ _sortId, _idx, ...rest }) => rest);
              const updated = { ...form, customFields: next };
              setForm(updated);
              onDirtyChange?.(JSON.stringify(updated) !== JSON.stringify(initialForm));
            }}
            renderItem={(cf, { dragHandleProps }) => {
              const idx = cf._idx;
              const linkCheck = cf.value?.trim() ? normalizeLink('custom', cf.value) : null;
              return (
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <DragHandle {...dragHandleProps} aria-label="Reorder link" />
                    <input
                      type="text"
                      value={cf.label}
                      onChange={(e) => {
                        const next = form.customFields.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        );
                        const updated = { ...form, customFields: next };
                        setForm(updated);
                        onDirtyChange?.(JSON.stringify(updated) !== JSON.stringify(initialForm));
                      }}
                      placeholder="Enter link name"
                      className="w-1/3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                    <input
                      type="text"
                      value={cf.value}
                      onChange={(e) => {
                        const next = form.customFields.map((item, i) =>
                          i === idx ? { ...item, value: e.target.value } : item
                        );
                        const updated = { ...form, customFields: next };
                        setForm(updated);
                        onDirtyChange?.(JSON.stringify(updated) !== JSON.stringify(initialForm));
                      }}
                      placeholder="Enter link"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = form.customFields.filter((_, i) => i !== idx);
                        const updated = { ...form, customFields: next };
                        setForm(updated);
                        onDirtyChange?.(JSON.stringify(updated) !== JSON.stringify(initialForm));
                      }}
                      className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                      aria-label="Remove link"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {linkCheck?.error && (
                    <p className="pl-7 text-[11px] text-red-600">{linkCheck.error}</p>
                  )}
                </div>
              );
            }}
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            const updated = {
              ...form,
              customFields: [...form.customFields, { label: '', value: '' }],
            };
            setForm(updated);
            onDirtyChange?.(JSON.stringify(updated) !== JSON.stringify(initialForm));
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add link
        </Button>
        <div className="sticky bottom-0 bg-white pt-4 pb-1 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isDirty && (
              <>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                  Unsaved changes
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setForm(initialForm);
                    onDirtyChange?.(false);
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Discard
                </button>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2">
            {onCancel && (
              <Button variant="secondary" onClick={onCancel}>
                Close
              </Button>
            )}
            <Button type="submit" disabled={!isDirty || mutation.isPending}>
              {mutation.isPending ? 'Saving...' : submitLabel}
            </Button>
          </div>
        </div>
      </div>
    </form>

    <ConfirmDialog
      isOpen={blocker.state === 'blocked'}
      onClose={() => blocker.reset()}
      onConfirm={() => blocker.proceed()}
      title="Discard changes?"
      message="You have unsaved changes in Personal details. If you leave now, they will be lost."
      confirmLabel="Discard changes"
      variant="danger"
      defaultFocus="cancel"
    />
    </>
  );
}
