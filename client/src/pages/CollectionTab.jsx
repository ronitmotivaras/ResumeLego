import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import { collectionsApi } from '../api/libraryApi';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';
import Button from '../components/Button';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import Input from '../components/Input';
import CenteredDialog from '../components/CenteredDialog';
import DateField from '../components/DateField';
import ConfirmDialog from '../components/ConfirmDialog';
import SkillGroupsPage from './SkillGroupsPage';
import ProjectsPage from './ProjectsPage';
import ExperiencePage from './ExperiencePage';
import EducationPage from './EducationPage';
import SummaryPage from './SummaryPage';

const emptyEntries = {
  title: '',
  subtitle: '',
  startDate: '',
  endDate: '',
  link: '',
  bulletsText: '',
};

const emptySimple = {
  text: '',
  date: '',
};

export default function CollectionTab() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data: collections = [] } = useQuery({
    queryKey: ['collections'],
    queryFn: collectionsApi.getAll,
  });

  const collection = collections.find((c) => c._id === id || c.slug === id);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['collection-items', collection?._id],
    queryFn: () => collectionsApi.getItems(collection._id),
    enabled: Boolean(collection?._id),
  });

  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [entriesForm, setEntriesForm] = useState(emptyEntries);
  const [simpleForm, setSimpleForm] = useState(emptySimple);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [orderedIds, setOrderedIds] = useState([]);

  const createMutation = useMutation({
    mutationFn: (data) => collectionsApi.createItem(collection._id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collection-items', collection._id] });
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      toast.success('Item added');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ itemId, data }) =>
      collectionsApi.updateItem(collection._id, itemId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collection-items', collection._id] });
      toast.success('Item updated');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update'),
  });

  const deleteMutation = useMutation({
    mutationFn: (itemId) => collectionsApi.removeItem(collection._id, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['collection-items', collection._id] });
      queryClient.invalidateQueries({ queryKey: ['collections'] });
      setDeleteTarget(null);
      toast.success('Item deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  if (!collection) {
  
  const orderedItems = orderedIds.length
    ? orderedIds
        .map((id) => items.find((i) => i._id === id))
        .filter(Boolean)
        .concat(items.filter((i) => !orderedIds.includes(i._id)))
    : items;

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
      <div className="text-sm text-slate-500">Collection not found.</div>
    );
  }

  if (collection.templateType === 'skills') return <SkillGroupsPage />;
  if (collection.templateType === 'projects') return <ProjectsPage />;
  if (collection.templateType === 'experience') return <ExperiencePage />;
  if (collection.templateType === 'education') return <EducationPage />;
  if (collection.templateType === 'summary') return <SummaryPage />;

  const isSimple = collection.templateType === 'simple' || collection.style === 'simple';

  const openCreate = () => {
    setEditing(null);
    setEntriesForm(emptyEntries);
    setSimpleForm(emptySimple);
    setIsOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    if (isSimple) {
      setSimpleForm({ text: item.text || '', date: item.date || '' });
    } else {
      setEntriesForm({
        title: item.title || '',
        subtitle: item.subtitle || '',
        startDate: item.startDate || '',
        endDate: item.endDate || '',
        link: item.link || '',
        bulletsText: (item.bullets || []).join('\n'),
      });
    }
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = isSimple
      ? { text: simpleForm.text.trim(), date: simpleForm.date.trim() }
      : {
          title: entriesForm.title.trim(),
          subtitle: entriesForm.subtitle.trim(),
          startDate: entriesForm.startDate.trim(),
          endDate: entriesForm.endDate.trim(),
          link: entriesForm.link.trim(),
          bullets: entriesForm.bulletsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        };

    if (editing) {
      updateMutation.mutate({ itemId: editing._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };


  const orderedItems = orderedIds.length
    ? orderedIds
        .map((id) => items.find((i) => i._id === id))
        .filter(Boolean)
        .concat(items.filter((i) => !orderedIds.includes(i._id)))
    : items;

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

  const isCert = collection.starterKey === 'certifications';
  const isAch = collection.starterKey === 'achievements';
  const singularLabel = isCert ? 'certification' : isAch ? 'achievement' : isSimple ? 'item' : 'entry';
  const pageSubtitle = isCert
    ? 'Courses and licenses you completed.'
    : isAch
    ? 'Awards and highlights you want to show.'
    : 'Items you can add to any resume.';

  return (
    <PageContainer>
      <PageHeader
        backLink={{ to: '/library', label: 'Back to library' }}
        title={collection.name}
        subtitle={pageSubtitle}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add {singularLabel}
          </Button>
        }
      />

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading items...</div>
      ) : items.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No items yet. Click &quot;Add item&quot; to create one.
        </div>
      ) : (
        <div className="mt-6 space-y-3">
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
              className={`bg-white rounded-xl border p-4 flex items-start justify-between gap-4 transition-all cursor-grab active:cursor-grabbing ${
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
                {isSimple ? (
                  <>
                    <div className="text-sm font-medium text-slate-900">
                      {item.text}
                    </div>
                    {item.date && (
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.date}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="text-sm font-semibold text-slate-900">
                      {item.title}
                      {item.subtitle && (
                        <span className="font-normal text-slate-600">
                          {' '}
                          — {item.subtitle}
                        </span>
                      )}
                    </div>
                    {(item.startDate || item.endDate) && (
                      <div className="text-xs text-slate-500 mt-0.5">
                        {[item.startDate, item.endDate].filter(Boolean).join(' – ')}
                      </div>
                    )}
                  </>
                )}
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
        title={editing ? `Edit ${singularLabel}` : `New ${singularLabel}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="collection-item-form"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save changes' : `Add ${singularLabel}`}
            </Button>
          </div>
        }
      >
        <form id="collection-item-form" onSubmit={handleSubmit} className="space-y-4">
          {isSimple ? (
            <>
              <Input
                label="Text"
                required
                value={simpleForm.text}
                onChange={(e) =>
                  setSimpleForm((p) => ({ ...p, text: e.target.value }))
                }
                placeholder="Enter item"
              />
              <DateField
                label="Date"
                value={simpleForm.date}
                onChange={(val) =>
                  setSimpleForm((p) => ({ ...p, date: val }))
                }
              />
            </>
          ) : (
            <>
              <Input
                label="Title"
                required
                value={entriesForm.title}
                onChange={(e) =>
                  setEntriesForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Enter title"
              />
              <Input
                label="Subtitle (optional)"
                value={entriesForm.subtitle}
                onChange={(e) =>
                  setEntriesForm((p) => ({ ...p, subtitle: e.target.value }))
                }
                placeholder="Enter subtitle"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DateField
                  label="Start date"
                  value={entriesForm.startDate}
                  onChange={(val) =>
                    setEntriesForm((p) => ({ ...p, startDate: val }))
                  }
                />
                <DateField
                  label="End date"
                  value={entriesForm.endDate}
                  onChange={(val) =>
                    setEntriesForm((p) => ({ ...p, endDate: val }))
                  }
                />
              </div>
              <Input
                label="Link (optional)"
                value={entriesForm.link}
                onChange={(e) =>
                  setEntriesForm((p) => ({ ...p, link: e.target.value }))
                }
                placeholder="Enter link"
              />
              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-700">
                  Bullet Points (one per line)
                </label>
                <textarea
                  rows={3}
                  value={entriesForm.bulletsText}
                  onChange={(e) =>
                    setEntriesForm((p) => ({ ...p, bulletsText: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </>
          )}
        </form>
      </CenteredDialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete item?"
        message="This item will be permanently deleted and removed from any resumes that use it."
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </PageContainer>
  );
}
