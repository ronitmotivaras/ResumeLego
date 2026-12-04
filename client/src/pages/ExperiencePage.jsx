import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { experienceApi } from '../api/libraryApi';
import Input from '../components/Input';
import Button from '../components/Button';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const emptyForm = {
  company: '',
  role: '',
  location: '',
  startDate: '',
  endDate: '',
  current: false,
  bulletsText: '',
};

export default function ExperiencePage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['experience'],
    queryFn: experienceApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: experienceApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['experience'] });
      toast.success('Experience added');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => experienceApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['experience'] });
      toast.success('Experience updated');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update'),
  });

  const deleteMutation = useMutation({
    mutationFn: experienceApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['experience'] });
      setDeleteTarget(null);
      toast.success('Experience deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      company: item.company || '',
      role: item.role || '',
      location: item.location || '',
      startDate: item.startDate || '',
      endDate: item.endDate || '',
      current: Boolean(item.current),
      bulletsText: (item.bullets || []).join('\n'),
    });
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
  };

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      company: form.company,
      role: form.role,
      location: form.location,
      startDate: form.startDate,
      endDate: form.current ? 'Present' : form.endDate,
      current: form.current,
      bullets: form.bulletsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    if (editing) {
      updateMutation.mutate({ id: editing._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Experience</h1>
          <p className="mt-1 text-sm text-slate-600">
            Your work history, internships, and roles.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Experience
        </Button>
      </div>

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading experience...</div>
      ) : items.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No experience entries yet.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {items.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-xl border border-slate-200 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {item.role} — {item.company}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {[item.location, `${item.startDate} – ${item.current ? 'Present' : item.endDate}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {item.bullets?.length > 0 && (
                <ul className="mt-3 list-disc list-inside space-y-1 text-sm text-slate-700">
                  {item.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit Experience' : 'Add Experience'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Role / Title"
              required
              value={form.role}
              onChange={handleChange('role')}
              placeholder="Software Engineer"
            />
            <Input
              label="Company"
              required
              value={form.company}
              onChange={handleChange('company')}
              placeholder="Acme Corp"
            />
            <Input
              label="Location"
              value={form.location}
              onChange={handleChange('location')}
              placeholder="Remote / New York, NY"
            />
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.current}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, current: e.target.checked }))
                  }
                />
                Currently working here
              </label>
            </div>
            <Input
              label="Start Date"
              value={form.startDate}
              onChange={handleChange('startDate')}
              placeholder="May 2023"
            />
            {!form.current && (
              <Input
                label="End Date"
                value={form.endDate}
                onChange={handleChange('endDate')}
                placeholder="Aug 2024"
              />
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">
              Bullet Points (one per line)
            </label>
            <textarea
              rows={4}
              value={form.bulletsText}
              onChange={handleChange('bulletsText')}
              placeholder="Led migration to microservices&#10;Reduced API latency by 40%"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save Changes' : 'Add Experience'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete experience?"
        message={`"${deleteTarget?.role} @ ${deleteTarget?.company}" will be permanently deleted and removed from any resumes that use it.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
