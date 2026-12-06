import { useState, useEffect, useMemo, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, X, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import { skillGroupsApi, skillsApi } from '../api/libraryApi';
import Input from '../components/Input';
import Button from '../components/Button';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import CenteredDialog from '../components/CenteredDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import LibraryBreadcrumb from '../components/LibraryBreadcrumb';

export default function SkillGroupsPage({ embedded = false }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [name, setName] = useState('');
  const [skillNames, setSkillNames] = useState(['']);
  const [isSaving, setIsSaving] = useState(false);
  const skillInputRefs = useRef([]);
  const shouldFocusLastRef = useRef(false);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [orderedIds, setOrderedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('skill-groups-order') || '[]');
    } catch {
      return [];
    }
  });

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['skill-groups'],
    queryFn: skillGroupsApi.getAll,
  });

  useEffect(() => {
    if (groups.length === 0) return;
    setOrderedIds((prev) => {
      const existing = new Set(groups.map((g) => g._id));
      const kept = prev.filter((id) => existing.has(id));
      const added = groups.map((g) => g._id).filter((id) => !kept.includes(id));
      return [...kept, ...added];
    });
  }, [groups]);

  const orderedGroups = useMemo(() => {
    if (orderedIds.length === 0) return groups;
    const map = new Map(groups.map((g) => [g._id, g]));
    const sorted = orderedIds.map((id) => map.get(id)).filter(Boolean);
    const remaining = groups.filter((g) => !orderedIds.includes(g._id));
    return [...sorted, ...remaining];
  }, [groups, orderedIds]);

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const currentOrder = orderedGroups.map((g) => g._id);
    const fromIdx = currentOrder.indexOf(draggedId);
    const toIdx = currentOrder.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...currentOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setOrderedIds(next);
    localStorage.setItem('skill-groups-order', JSON.stringify(next));
    setDraggedId(null);
    setDragOverId(null);
  };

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
    setSkillNames(['']);
    setIsOpen(true);
  };

  const openEdit = (group) => {
    setEditing(group);
    setName(group.name);
    setSkillNames(
      group.skillIds.length > 0 ? group.skillIds.map((s) => s.name) : ['']
    );
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setEditing(null);
  };

  const handleSkillChange = (idx, value) => {
    setSkillNames((prev) => prev.map((item, i) => (i === idx ? value : item)));
  };

  const addSkillField = () => {
    shouldFocusLastRef.current = true;
    setSkillNames((prev) => [...prev, '']);
  };

  useEffect(() => {
    if (shouldFocusLastRef.current) {
      shouldFocusLastRef.current = false;
      const lastInput = skillInputRefs.current[skillNames.length - 1];
      if (lastInput) lastInput.focus();
    }
  }, [skillNames.length]);

  const removeSkillField = (idx) => {
    setSkillNames((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = skillNames.map((s) => s.trim()).filter(Boolean);
    setIsSaving(true);
    try {
      const existingMap = new Map(
        allSkills.map((s) => [s.name.trim().toLowerCase(), s._id])
      );
      const skillIds = [];
      let createdAny = false;

      for (const skillName of cleaned) {
        const key = skillName.toLowerCase();
        if (existingMap.has(key)) {
          skillIds.push(existingMap.get(key));
        } else {
          const created = await skillsApi.create({ name: skillName });
          existingMap.set(key, created._id);
          skillIds.push(created._id);
          createdAny = true;
        }
      }

      if (createdAny) {
        queryClient.invalidateQueries({ queryKey: ['skills'] });
      }

      const payload = { name, skillIds };
      if (editing) {
        updateMutation.mutate({ id: editing._id, data: payload });
      } else {
        createMutation.mutate(payload);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save skills');
    } finally {
      setIsSaving(false);
    }
  };

  const content = (
    <>
      {!embedded ? (
        <PageHeader
          backLink={{ to: '/library', label: 'Back to library' }}
          title="Skill groups"
          subtitle="Group skills by role, for example AI or MERN, and set their display order."
          actions={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add group
            </Button>
          }
        />
      ) : (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Skill groups</h1>
            <p className="mt-1 text-sm text-slate-600">
              Group skills by role (e.g. &quot;AI&quot;, &quot;MERN&quot;) and set their display order.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New group
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading skill groups...</div>
      ) : groups.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No skill groups yet. Create one to bundle skills for specific roles.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {groups.length > 5 && (
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search groups"
              aria-label="Search groups"
              className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          )}
          {orderedGroups
            .filter((g) =>
              g.name.toLowerCase().includes(search.trim().toLowerCase())
            )
            .map((group) => (
            <div
              key={group._id}
              draggable
              onDragStart={() => setDraggedId(group._id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverId !== group._id) setDragOverId(group._id);
              }}
              onDrop={() => handleDrop(group._id)}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`bg-white rounded-xl border p-5 transition-all cursor-grab active:cursor-grabbing ${
                draggedId === group._id
                  ? 'opacity-50 border-slate-300'
                  : dragOverId === group._id
                    ? 'border-slate-900 ring-1 ring-slate-900'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-slate-400 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-900">
                    {group.name}
                  </h2>
                </div>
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

      <CenteredDialog
        open={isOpen}
        onClose={closeModal}
        title={editing ? 'Edit skill group' : 'New skill group'}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="skill-group-form"
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editing ? 'Save changes' : 'Add group'}
            </Button>
          </div>
        }
      >
        <form id="skill-group-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Group Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter group name"
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Skills
            </label>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {skillNames.map((skillName, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    ref={(el) => {
                      skillInputRefs.current[idx] = el;
                    }}
                    type="text"
                    value={skillName}
                    onChange={(e) => handleSkillChange(idx, e.target.value)}
                    placeholder="Type a skill, press Enter"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => removeSkillField(idx)}
                    aria-label="Remove skill"
                    className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={addSkillField}>
              <Plus className="h-3.5 w-3.5" />
              Add skill
            </Button>
          </div>

        </form>
      </CenteredDialog>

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
    </>
  );

  return embedded ? content : <PageContainer>{content}</PageContainer>;
}
