import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { skillGroupsApi, skillsApi } from '../api/libraryApi';
import { moveItem } from '../utils/reorder';
import Input from '../components/Input';
import Button from '../components/Button';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function SkillGroupsPage() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['skill-groups'],
    queryFn: skillGroupsApi.getAll,
  });

  const { data: allSkills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: skillGroupsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skill-groups'] });
      toast.success('Skill group created');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create group'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => skillGroupsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skill-groups'] });
      toast.success('Skill group updated');
      closeModal();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update group'),
  });

  const deleteMutation = useMutation({
    mutationFn: skillGroupsApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skill-groups'] });
      setDeleteTarget(null);
      toast.success('Skill group deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete group'),
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSelectedIds([]);
    setIsOpen(true);
  };

  const openEdit = (group) => {
    setEditing(group);
    setName(group.name);
    setSelectedIds(group.skillIds.map((s) => s._id));
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
  };

  const toggleSkill = (skillId) => {
    setSelectedIds((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { name, skillIds: selectedIds };
    if (editing) {
      updateMutation.mutate({ id: editing._id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const skillMap = new Map(allSkills.map((s) => [s._id, s]));

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Skill Groups</h1>
          <p className="mt-1 text-sm text-slate-600">
            Group skills by role (e.g. &quot;AI&quot;, &quot;MERN&quot;) and set their display order.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Group
        </Button>
      </div>

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading skill groups...</div>
      ) : groups.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No skill groups yet. Create one to bundle skills for specific roles.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {groups.map((group) => (
            <div
              key={group._id}
              className="bg-white rounded-xl border border-slate-200 p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  {group.name}
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(group)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(group)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {group.skillIds.length === 0 ? (
                  <span className="text-xs text-slate-400">No skills selected</span>
                ) : (
                  group.skillIds.map((skill) => (
                    <span
                      key={skill._id}
                      className="px-2.5 py-1 rounded-md bg-slate-100 text-xs font-medium text-slate-700"
                    >
                      {skill.name}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit Skill Group' : 'New Skill Group'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Group Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. AI / Machine Learning"
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Select Skills
            </label>
            {allSkills.length === 0 ? (
              <p className="text-xs text-slate-500">
                Add skills on the Skills page first.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-2 grid grid-cols-2 gap-1.5">
                {allSkills.map((skill) => (
                  <label
                    key={skill._id}
                    className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-50 text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(skill._id)}
                      onChange={() => toggleSkill(skill._id)}
                    />
                    <span className="truncate">{skill.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {selectedIds.length > 0 && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Display Order
              </label>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-44 overflow-y-auto">
                {selectedIds.map((id, idx) => {
                  const skill = skillMap.get(id);
                  if (!skill) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between px-3 py-1.5 text-sm"
                    >
                      <span>{skill.name}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setSelectedIds((prev) => moveItem(prev, idx, -1))
                          }
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedIds.length - 1}
                          onClick={() =>
                            setSelectedIds((prev) => moveItem(prev, idx, 1))
                          }
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save Changes' : 'Create Group'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete skill group?"
        message={`"${deleteTarget?.name}" will be permanently deleted and removed from any resumes that use it.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
