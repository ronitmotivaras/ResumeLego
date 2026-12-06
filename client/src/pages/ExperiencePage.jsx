import { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, X, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import { experienceApi } from '../api/libraryApi';
import { formatMonth } from '../utils/formatMonth';
import Input from '../components/Input';
import Button from '../components/Button';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import CenteredDialog from '../components/CenteredDialog';
import DateField from '../components/DateField';
import ConfirmDialog from '../components/ConfirmDialog';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';

const emptyForm = {
  company: '',
  role: '',
  location: '',
  workType: 'Onsite',
  startDate: '',
  endDate: '',
  current: false,
  bullets: [''],
};

export default function ExperiencePage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const bulletInputRefs = useRef([]);
  const shouldFocusLastRef = useRef(false);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['experience'],
    queryFn: experienceApi.getAll,
  });

  const sortedItems = useMemo(() => {
    const parseDate = (d) => {
      if (!d) return 0;
      const t = Date.parse(d);
      return Number.isNaN(t) ? 0 : t;
    };
    return [...items].sort((a, b) => {
      const aCurrent = a.current || a.endDate === 'Present';
      const bCurrent = b.current || b.endDate === 'Present';
      if (aCurrent !== bCurrent) return aCurrent ? -1 : 1;
      const endDiff = parseDate(b.endDate) - parseDate(a.endDate);
      if (endDiff !== 0) return endDiff;
      return parseDate(b.startDate) - parseDate(a.startDate);
    });
  }, [items]);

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
      workType: item.workType || 'Onsite',
      startDate: item.startDate || '',
      endDate: item.endDate || '',
      current: Boolean(item.current),
      bullets: item.bullets?.length > 0 ? item.bullets : [''],
    });
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
  };

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleBulletChange = (idx, value) => {
    setForm((prev) => ({
      ...prev,
      bullets: prev.bullets.map((b, i) => (i === idx ? value : b)),
    }));
  };

  const addBulletField = () => {
    shouldFocusLastRef.current = true;
    setForm((prev) => ({ ...prev, bullets: [...prev.bullets, ''] }));
  };

  const removeBulletField = (idx) => {
    setForm((prev) => ({
      ...prev,
      bullets: prev.bullets.filter((_, i) => i !== idx),
    }));
  };

  useEffect(() => {
    if (shouldFocusLastRef.current) {
      shouldFocusLastRef.current = false;
      const lastInput = bulletInputRefs.current[form.bullets.length - 1];
      if (lastInput) lastInput.focus();
    }
  }, [form.bullets.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      company: form.company,
      role: form.role,
      location: form.location,
      workType: form.workType,
      startDate: form.startDate,
      endDate: form.current ? 'Present' : form.endDate,
      current: form.current,
      bullets: form.bullets.map((s) => s.trim()).filter(Boolean),
    };

    if (editing) {
      updateMutation.mutate({ id: editing._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [orderedIds, setOrderedIds] = useState([]);

  const orderedItems = orderedIds.length
    ? orderedIds
        .map((id) => sortedItems.find((i) => i._id === id))
        .filter(Boolean)
        .concat(sortedItems.filter((i) => !orderedIds.includes(i._id)))
    : sortedItems;

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = orderedItems.map((i) => i._id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setOrderedIds(next);
    setDraggedId(null);
    setDragOverId(null);
  };

  return (
    <PageContainer>
      <PageHeader
        backLink={{ to: '/library', label: 'Back to library' }}
        title="Experience"
        subtitle="Your work history, internships and roles."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add experience
          </Button>
        }
      />

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading experience...</div>
      ) : items.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No experience entries yet.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orderedItems.map((item) => (
            <div
              key={item._id}
              draggable
              onDragStart={() => setDraggedId(item._id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverId !== item._id) setDragOverId(item._id);
              }}
              onDrop={() => handleDrop(item._id)}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`bg-white rounded-xl border p-5 transition-all cursor-grab active:cursor-grabbing ${
                draggedId === item._id
                  ? 'opacity-50 border-slate-300'
                  : dragOverId === item._id
                  ? 'border-slate-900 ring-1 ring-slate-900'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2">
                  <GripVertical className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {item.role} — {item.company}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {[item.location, `${formatMonth(item.startDate)} – ${item.current ? 'Present' : formatMonth(item.endDate)}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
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

      <CenteredDialog
        open={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit experience' : 'New experience'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="experience-form"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save changes' : 'Add experience'}
            </Button>
          </div>
        }
      >
        <form id="experience-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Role / Title"
              required
              value={form.role}
              onChange={handleChange('role')}
              placeholder="Enter role"
            />
            <Input
              label="Company"
              required
              value={form.company}
              onChange={handleChange('company')}
              placeholder="Enter company name"
            />
            <Input
              label="Location"
              value={form.location}
              onChange={handleChange('location')}
              placeholder="Enter location"
            />
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">
                Type
              </label>
              <select
                value={form.workType}
                onChange={handleChange('workType')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                <option value="Onsite">Onsite</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex items-center">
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
            <DateField
              label="Start date"
              value={form.startDate}
              onChange={(val) => setForm((prev) => ({ ...prev, startDate: val }))}
            />
            {!form.current && (
              <DateField
                label="End date"
                value={form.endDate}
                onChange={(val) => setForm((prev) => ({ ...prev, endDate: val }))}
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Description
            </label>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {form.bullets.map((bullet, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    ref={(el) => {
                      bulletInputRefs.current[idx] = el;
                    }}
                    type="text"
                    value={bullet}
                    onChange={(e) => handleBulletChange(idx, e.target.value)}
                    placeholder="Describe what you did"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => removeBulletField(idx)}
                    aria-label="Remove bullet"
                    className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={addBulletField}>
              <Plus className="h-3.5 w-3.5" />
              Add bullet
            </Button>
          </div>

        </form>
      </CenteredDialog>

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
    </PageContainer>
  );
}
