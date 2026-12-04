import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { profileApi } from '../api/libraryApi';
import Input from '../components/Input';
import Button from '../components/Button';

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

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyProfile);

  const { data, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: profileApi.get,
  });

  useEffect(() => {
    if (data) {
      setForm({
        fullName: data.fullName || '',
        headline: data.headline || '',
        email: data.email || '',
        phone: data.phone || '',
        location: data.location || '',
        linkedin: data.linkedin || '',
        github: data.github || '',
        portfolio: data.portfolio || '',
        summary: data.summary || '',
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: profileApi.update,
    onSuccess: (updated) => {
      queryClient.setQueryData(['profile'], updated);
      toast.success('Profile saved');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    },
  });

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  if (isLoading) {
    return <div className="text-sm text-slate-500">Loading profile...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900">Personal Details</h1>
      <p className="mt-1 text-sm text-slate-600">
        Your personal details and summary used across all resumes.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 bg-white rounded-xl border border-slate-200 p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            value={form.fullName}
            onChange={handleChange('fullName')}
            placeholder="Jane Doe"
          />
          <Input
            label="Headline"
            value={form.headline}
            onChange={handleChange('headline')}
            placeholder="Full-Stack & AI Engineer"
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={handleChange('email')}
            placeholder="jane@example.com"
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={handleChange('phone')}
            placeholder="+1 555 123 4567"
          />
          <Input
            label="Location"
            value={form.location}
            onChange={handleChange('location')}
            placeholder="San Francisco, CA"
          />
          <Input
            label="LinkedIn"
            value={form.linkedin}
            onChange={handleChange('linkedin')}
            placeholder="linkedin.com/in/janedoe"
          />
          <Input
            label="GitHub"
            value={form.github}
            onChange={handleChange('github')}
            placeholder="github.com/janedoe"
          />
          <Input
            label="Portfolio"
            value={form.portfolio}
            onChange={handleChange('portfolio')}
            placeholder="janedoe.dev"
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

        <div className="flex justify-end">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>
      </form>
    </div>
  );
}
