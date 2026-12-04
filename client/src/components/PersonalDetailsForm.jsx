import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
          label="Headline"
          value={form.headline}
          onChange={handleChange('headline')}
          placeholder="Enter headline"
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          placeholder="Enter email"
        />
        <Input
          label="Phone"
          value={form.phone}
          onChange={handleChange('phone')}
          placeholder="Enter phone number"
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

      <div className="space-y-1">
        <label className="block text-sm font-medium text-slate-700">
          Professional Summary
        </label>
        <textarea
          rows={4}
          value={form.summary}
          onChange={handleChange('summary')}
          placeholder="Brief overview of your experience and strengths..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
        />
      </div>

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
    </form>
  );
}
