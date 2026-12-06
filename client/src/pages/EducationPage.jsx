import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import { educationApi } from '../api/libraryApi';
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
  institution: '',
  degree: '',
  field: '',
  startDate: '',
  endDate: '',
  grade: '',
};

export default function EducationPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['education'],
    queryFn: educationApi.getAll,
  });

  const sortedItems = useMemo(() => {
    const parseDate = (d) => {
      if (!d) return 0;
      const t = Date.parse(d);
      return Number.isNaN(t) ? 0 : t;
    };
    return [...items].sort((a, b) => {
      const endDiff = parseDate(b.endDate) - parseDate(a.endDate);
      if (endDiff !== 0) return endDiff;
      return parseDate(b.startDate) - parseDate(a.startDate);
    });
  }, [items]);

  const createMutation = useMutation({
    mutationFn: educationApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education'] });
      toast.success('Education added');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => educationApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education'] });
      toast.success('Education updated');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update'),
  });

  const deleteMutation = useMutation({
    mutationFn: educationApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education'] });
      setDeleteTarget(null);
      toast.success('Education deleted');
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
      institution: item.institution || '',
      degree: item.degree || '',
      field: item.field || '',
      startDate: item.startDate || '',
      endDate: item.endDate || '',
      grade: item.grade || '',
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
    if (editing) {
      updateMutation.mutate({ id: editing._id, data: form });
    } else {
      createMutation.mutate(form);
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
        title="Education"
        subtitle="Your degrees and schools."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add education
          </Button>
        }
      />

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading education...</div>
      ) : items.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No education entries yet.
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
              className={`bg-white rounded-xl border p-5 flex items-start justify-between gap-4 transition-all cursor-grab active:cursor-grabbing ${
                draggedId === item._id
                  ? 'opacity-50 border-slate-300'
                  : dragOverId === item._id
                  ? 'border-slate-900 ring-1 ring-slate-900'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start gap-2">
                <GripVertical className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {item.degree}
                    {item.field ? ` in ${item.field}` : ''}
                  </h2>
                <p className="text-sm text-slate-700 mt-0.5">{item.institution}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {[
                    item.startDate && item.endDate
                      ? `${formatMonth(item.startDate)} – ${formatMonth(item.endDate)}`
                      : formatMonth(item.endDate || item.startDate),
                    item.grade ? `Grade: ${item.grade}` : '',
                  ]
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
          ))}
        </div>
      )}

      <CenteredDialog
        open={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit education' : 'New education'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="education-form"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save changes' : 'Add education'}
            </Button>
          </div>
        }
      >
        <form id="education-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Institution"
            required
            value={form.institution}
            onChange={handleChange('institution')}
            placeholder="Enter school or university name"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Degree"
              required
              value={form.degree}
              onChange={handleChange('degree')}
              placeholder="Enter degree"
            />
            <Input
              label="Field of Study"
              value={form.field}
              onChange={handleChange('field')}
              placeholder="Enter field of study"
            />
            <DateField
              label="Start date"
              value={form.startDate}
              onChange={(val) => setForm((prev) => ({ ...prev, startDate: val }))}
            />
            <DateField
              label="End date"
              value={form.endDate}
              onChange={(val) => setForm((prev) => ({ ...prev, endDate: val }))}
            />
          </div>
          <Input
            label="Grade / GPA (optional)"
            value={form.grade}
            onChange={handleChange('grade')}
            placeholder="Enter grade or GPA"
          />
        </form>
      </CenteredDialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete education?"
        message={`"${deleteTarget?.degree} — ${deleteTarget?.institution}" will be permanently deleted and removed from any resumes that use it.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </PageContainer>
  );
}
