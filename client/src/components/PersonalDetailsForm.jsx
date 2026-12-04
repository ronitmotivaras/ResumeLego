import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { profileApi } from '../api/libraryApi';
import Input from './Input';
import Button from './Button';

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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Full Name"
          value={form.fullName}
          onChange={handleChange('fullName')}
          placeholder="Enter full name"
        />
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
        <Input
          label="LinkedIn"
          value={form.linkedin}
          onChange={handleChange('linkedin')}
          placeholder="Enter LinkedIn URL"
        />
        <Input
          label="GitHub"
          value={form.github}
          onChange={handleChange('github')}
          placeholder="Enter GitHub URL"
        />
        <Input
          label="Portfolio"
          value={form.portfolio}
          onChange={handleChange('portfolio')}
          placeholder="Enter portfolio URL"
        />
      </div>

      {form.customFields.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="text-xs font-medium text-slate-500">Additional Details</div>
          {form.customFields.map((cf, idx) => (
            <div key={idx} className="flex items-center gap-2">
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
                placeholder="Label (e.g. Twitter)"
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
                placeholder="Value"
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
                aria-label="Remove field"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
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
          Add field
        </Button>
        <div className="flex justify-end gap-2">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              Close
            </Button>
          )}
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
