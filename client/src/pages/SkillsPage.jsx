import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { skillsApi } from '../api/libraryApi';
import Input from '../components/Input';
import Button from '../components/Button';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';
import SkillGroupsPage from './SkillGroupsPage';

export default function SkillsPage() {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState('skills');
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');

  const { data: skills = [], isLoading } = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: skillsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      toast.success('Skill added');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add skill'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => skillsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['skill-groups'] });
      toast.success('Skill updated');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update skill'),
  });

  const deleteMutation = useMutation({
    mutationFn: skillsApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['skill-groups'] });
      setDeleteTarget(null);
      toast.success('Skill deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete skill'),
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('');
    setIsOpen(true);
  };

  const openEdit = (skill) => {
    setEditing(skill);
    setName(skill.name);
    setCategory(skill.category || '');
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editing) {
      updateMutation.mutate({ id: editing._id, data: { name, category } });
    } else {
      createMutation.mutate({ name, category });
    }
  };

  return (
    <PageContainer>
      <PageHeader
        backLink={{ to: '/library', label: 'Back to library' }}
        title="Skills"
        subtitle="Add individual skills once, then organize them into skill groups."
        actions={
          subTab === 'skills' ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add skill
            </Button>
          ) : null
        }
      />
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 mb-5">
        <button
          type="button"
          onClick={() => setSubTab('skills')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
            subTab === 'skills'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Skills
        </button>
        <button
          type="button"
          onClick={() => setSubTab('groups')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
            subTab === 'groups'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Groups
        </button>
      </div>

      {subTab === 'groups' ? (
        <SkillGroupsPage embedded />
      ) : (
        <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Skills</h1>
          <p className="mt-1 text-sm text-slate-600">
            Add individual skills once, then organize them into Skill Groups.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Skill
        </Button>
      </div>

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading skills...</div>
      ) : skills.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No skills yet. Click &quot;Add skill&quot; to create your first skill.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {skills.map((skill) => (
            <div
              key={skill._id}
              className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between"
            >
              <div>
                <div className="font-medium text-sm text-slate-900">{skill.name}</div>
                {skill.category && (
                  <div className="text-xs text-slate-500">{skill.category}</div>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(skill)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(skill)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit skill' : 'Add skill'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Skill Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter skill name"
          />
          <Input
            label="Category (optional)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Enter category"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save changes' : 'Add skill'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete skill?"
        message={`"${deleteTarget?.name}" will be permanently deleted and removed from any skill groups.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
        </>
      )}
    </PageContainer>
  );
}
