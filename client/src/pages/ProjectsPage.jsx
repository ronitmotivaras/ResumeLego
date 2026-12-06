import { useState, useEffect, useRef, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, X, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectsApi } from '../api/libraryApi';
import Input from '../components/Input';
import Button from '../components/Button';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import CenteredDialog from '../components/CenteredDialog';
import DateField from '../components/DateField';
import ConfirmDialog from '../components/ConfirmDialog';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';

const emptyForm = {
  title: '',
  description: '',
  bullets: [''],
  techStackText: '',
  liveLink: '',
  githubLink: '',
  startDate: '',
  endDate: '',
};

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const bulletInputRefs = useRef([]);
  const shouldFocusLastRef = useRef(false);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [orderedIds, setOrderedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('projects-order') || '[]');
    } catch {
      return [];
    }
  });

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.getAll,
  });

  useEffect(() => {
    if (projects.length === 0) return;
    setOrderedIds((prev) => {
      const existing = new Set(projects.map((p) => p._id));
      const kept = prev.filter((id) => existing.has(id));
      const added = projects.map((p) => p._id).filter((id) => !kept.includes(id));
      return [...kept, ...added];
    });
  }, [projects]);

  const orderedProjects = useMemo(() => {
    if (orderedIds.length === 0) return projects;
    const map = new Map(projects.map((p) => [p._id, p]));
    const sorted = orderedIds.map((id) => map.get(id)).filter(Boolean);
    const remaining = projects.filter((p) => !orderedIds.includes(p._id));
    return [...sorted, ...remaining];
  }, [projects, orderedIds]);

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const currentOrder = orderedProjects.map((p) => p._id);
    const fromIdx = currentOrder.indexOf(draggedId);
    const toIdx = currentOrder.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...currentOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setOrderedIds(next);
    localStorage.setItem('projects-order', JSON.stringify(next));
    setDraggedId(null);
    setDragOverId(null);
  };

  const createMutation = useMutation({
    mutationFn: projectsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project added');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add project'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => projectsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project updated');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update project'),
  });

  const deleteMutation = useMutation({
    mutationFn: projectsApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setDeleteTarget(null);
      toast.success('Project deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete project'),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title || '',
      description: p.description || '',
      bullets: p.bullets?.length > 0 ? p.bullets : [''],
      techStackText: (p.techStack || []).join(', '),
      liveLink: p.liveLink || '',
      githubLink: p.githubLink || '',
      startDate: p.startDate || '',
      endDate: p.endDate || '',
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
      title: form.title,
      description: form.description,
      bullets: form.bullets.map((s) => s.trim()).filter(Boolean),
      techStack: form.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      liveLink: form.liveLink,
      githubLink: form.githubLink,
      startDate: form.startDate,
      endDate: form.endDate,
    };

    if (editing) {
      updateMutation.mutate({ id: editing._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        backLink={{ to: '/library', label: 'Back to library' }}
        title="Projects"
        subtitle="Save your projects once and pick which ones to include in each resume."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add project
          </Button>
        }
      />

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No projects yet. Click &quot;Add project&quot; to create one.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orderedProjects.map((p) => (
            <div
              key={p._id}
              draggable
              onDragStart={() => setDraggedId(p._id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverId !== p._id) setDragOverId(p._id);
              }}
              onDrop={() => handleDrop(p._id)}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`bg-white rounded-xl border p-5 transition-all cursor-grab active:cursor-grabbing ${
                draggedId === p._id
                  ? 'opacity-50 border-slate-300'
                  : dragOverId === p._id
                    ? 'border-slate-900 ring-1 ring-slate-900'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2">
                  <GripVertical className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {p.title}
                    </h2>
                    {p.description && (
                      <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {p.techStack?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.techStack.map((tech, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-slate-100 text-xs text-slate-700"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <CenteredDialog
        open={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit project' : 'New project'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="project-form"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save changes' : 'Add project'}
            </Button>
          </div>
        }
      >
        <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Project Title"
            required
            value={form.title}
            onChange={handleChange('title')}
            placeholder="Enter project name"
          />
          <Input
            label="Short Description"
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Describe the project in one or two lines"
          />
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Bullet Points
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
                    placeholder="Describe what you built or improved"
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
          <Input
            label="Tech Stack"
            value={form.techStackText}
            onChange={handleChange('techStackText')}
            placeholder="Type a technology, press Enter"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="GitHub Link"
              value={form.githubLink}
              onChange={handleChange('githubLink')}
              placeholder="Enter GitHub link"
            />
            <Input
              label="Live Link"
              value={form.liveLink}
              onChange={handleChange('liveLink')}
              placeholder="Enter live link"
            />
            <DateField
              label="Start date"
              value={form.startDate}
              onChange={(val) => setForm((f) => ({ ...f, startDate: val }))}
            />
            <div>
              {form.endDate !== 'Present' && (
                <DateField
                  label="End date"
                  value={form.endDate}
                  onChange={(val) => setForm((f) => ({ ...f, endDate: val }))}
                />
              )}
              <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.endDate === 'Present'}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, endDate: e.target.checked ? 'Present' : '' }))
                  }
                  className="rounded border-slate-300"
                />
                Ongoing
              </label>
            </div>
          </div>
        </form>
      </CenteredDialog>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete project?"
        message={`"${deleteTarget?.title}" will be permanently deleted and removed from any resumes that use it.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </PageContainer>
  );
}
