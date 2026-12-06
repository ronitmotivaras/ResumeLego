import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import { summariesApi } from '../api/libraryApi';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';
import Input from '../components/Input';
import Button from '../components/Button';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import CenteredDialog from '../components/CenteredDialog';
import ConfirmDialog from '../components/ConfirmDialog';

export default function SummaryPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [label, setLabel] = useState('');
  const [text, setText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [orderedIds, setOrderedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('summaries-order') || '[]');
    } catch {
      return [];
    }
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['summaries'],
    queryFn: summariesApi.getAll,
  });

  useEffect(() => {
    if (items.length === 0) return;
    setOrderedIds((prev) => {
      const existing = new Set(items.map((item) => item._id));
      const kept = prev.filter((id) => existing.has(id));
      const added = items.map((item) => item._id).filter((id) => !kept.includes(id));
      return [...kept, ...added];
    });
  }, [items]);

  const orderedItems = useMemo(() => {
    if (orderedIds.length === 0) return items;
    const map = new Map(items.map((item) => [item._id, item]));
    const sorted = orderedIds.map((id) => map.get(id)).filter(Boolean);
    const remaining = items.filter((item) => !orderedIds.includes(item._id));
    return [...sorted, ...remaining];
  }, [items, orderedIds]);

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const currentOrder = orderedItems.map((item) => item._id);
    const fromIdx = currentOrder.indexOf(draggedId);
    const toIdx = currentOrder.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...currentOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setOrderedIds(next);
    localStorage.setItem('summaries-order', JSON.stringify(next));
    setDraggedId(null);
    setDragOverId(null);
  };

  const createMutation = useMutation({
    mutationFn: summariesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['summaries'] });
      queryClient.invalidateQueries({ queryKey: ['library-summary'] });
      toast.success('Summary added');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => summariesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['summaries'] });
      queryClient.invalidateQueries({ queryKey: ['library-summary'] });
      toast.success('Summary updated');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update'),
  });

  const deleteMutation = useMutation({
    mutationFn: summariesApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['summaries'] });
      queryClient.invalidateQueries({ queryKey: ['library-summary'] });
      setDeleteTarget(null);
      toast.success('Summary deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  const openCreate = () => {
    setEditing(null);
    setLabel('');
    setText('');
    setIsOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setLabel(item.label || '');
    setText(item.text || '');
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { label: label.trim(), text: text.trim() };
    if (editing) {
      updateMutation.mutate({ id: editing._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const columns = [
    {
      key: 'label',
      label: 'Label',
      sortable: true,
      sortValue: (r) => r.label.toLowerCase(),
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900">{r.label}</div>
          <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{r.text}</div>
        </div>
      ),
    },
    {
      key: 'actions',
      label: '',
      className: 'w-24 text-right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEdit(r)}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        backLink={{ to: '/library', label: 'Back to library' }}
        title="Summary"
        subtitle="Save multiple role-specific summaries and pick one per resume."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add summary
          </Button>
        }
      />

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading summaries...</div>
      ) : orderedItems.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No summaries yet. Click &quot;Add summary&quot; to create one.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orderedItems.map((r) => (
            <div
              key={r._id}
              draggable
              onDragStart={() => setDraggedId(r._id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverId !== r._id) setDragOverId(r._id);
              }}
              onDrop={() => handleDrop(r._id)}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`bg-white rounded-xl border p-5 transition-all cursor-grab active:cursor-grabbing ${
                draggedId === r._id
                  ? 'opacity-50 border-slate-300'
                  : dragOverId === r._id
                    ? 'border-slate-900 ring-1 ring-slate-900'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2">
                  <GripVertical className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {r.label}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">{r.text}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(r)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CenteredDialog
        open={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit summary' : 'New summary'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="summary-form"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save changes' : 'Add summary'}
            </Button>
          </div>
        }
      >
        <form id="summary-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Label"
            required
            maxLength={60}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Enter a name for this summary"
          />
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700">
                Summary Text<span className="text-red-500 ml-0.5">*</span>
              </label>
              <span className="text-xs text-slate-400">{text.length} / 600</span>
            </div>
            <textarea
              rows={5}
              required
              maxLength={600}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write your summary"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </form>
      </CenteredDialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete summary?"
        message={`"${deleteTarget?.label}" will be permanently deleted and removed from any resumes that use it.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </PageContainer>
  );
}
