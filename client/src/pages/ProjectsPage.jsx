import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { projectsApi } from '../api/libraryApi';
import Input from '../components/Input';
import Button from '../components/Button';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const emptyForm = {
  title: '',
  description: '',
  bulletsText: '',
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

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.getAll,
  });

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
      bulletsText: (p.bullets || []).join('\n'),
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      description: form.description,
      bullets: form.bulletsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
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
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-600">
            Store your projects once and pick which ones to include per resume.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Project
        </Button>
      </div>

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No projects yet. Click &quot;Add Project&quot; to create one.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {projects.map((p) => (
            <div
              key={p._id}
              className="bg-white rounded-xl border border-slate-200 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {p.title}
                  </h2>
                  {p.description && (
                    <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                  )}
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

      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit Project' : 'Add Project'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Project Title"
            required
            value={form.title}
            onChange={handleChange('title')}
            placeholder="e.g. ResumeLego"
          />
          <Input
            label="Short Description"
            value={form.description}
            onChange={handleChange('description')}
            placeholder="One-line summary of what it does"
          />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">
              Bullet Points (one per line)
            </label>
            <textarea
              rows={4}
              value={form.bulletsText}
              onChange={handleChange('bulletsText')}
              placeholder="Built REST API with Express & MongoDB&#10;Implemented live A4 resume preview"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
          <Input
            label="Tech Stack (comma separated)"
            value={form.techStackText}
            onChange={handleChange('techStackText')}
            placeholder="React, Node.js, MongoDB, Tailwind CSS"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Date"
              value={form.startDate}
              onChange={handleChange('startDate')}
              placeholder="Jan 2025"
            />
            <Input
              label="End Date"
              value={form.endDate}
              onChange={handleChange('endDate')}
              placeholder="Present"
            />
            <Input
              label="Live Link"
              value={form.liveLink}
              onChange={handleChange('liveLink')}
              placeholder="https://..."
            />
            <Input
              label="GitHub Link"
              value={form.githubLink}
              onChange={handleChange('githubLink')}
              placeholder="https://github.com/..."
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
              {editing ? 'Save Changes' : 'Add Project'}
            </Button>
          </div>
        </form>
      </Modal>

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
    </div>
  );
}
