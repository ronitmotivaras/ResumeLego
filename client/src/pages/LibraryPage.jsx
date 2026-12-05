import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, IdCard } from 'lucide-react';
import toast from 'react-hot-toast';
import { libraryApi, collectionsApi } from '../api/libraryApi';
import CollectionRow from '../components/CollectionRow';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Input from '../components/Input';
import Button from '../components/Button';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import { useSelectMode } from '../utils/useSelectMode';

export default function LibraryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['library-summary'],
    queryFn: libraryApi.getSummary,
  });

  const { data: missingStarters = [] } = useQuery({
    queryKey: ['collection-starters'],
    queryFn: collectionsApi.getStarters,
  });

  const personal = data?.personalDetails || { filled: 0, total: 8 };
  const collections = data?.collections || [];

  const [search, setSearch] = useState('');
  const {
    selectMode,
    selectedIds,
    enterSelectMode,
    exitSelectMode,
    toggleSelect,
    toggleSelectAll,
  } = useSelectMode();
  const [menuId, setMenuId] = useState(null);

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newTab, setNewTab] = useState('starter');
  const [newName, setNewName] = useState('');
  const [newStyle, setNewStyle] = useState('entries');
  const [newError, setNewError] = useState('');

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameName, setRenameName] = useState('');
  const [renameError, setRenameError] = useState('');

  const [deleteTargets, setDeleteTargets] = useState(null);
  const [confirmText, setConfirmText] = useState('');

  const filtered = collections.filter((c) =>
    c.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const allFilteredIds = filtered.map((c) => c._id);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['library-summary'] });
    queryClient.invalidateQueries({ queryKey: ['collections'] });
    queryClient.invalidateQueries({ queryKey: ['collection-starters'] });
  };

  const createMutation = useMutation({
    mutationFn: collectionsApi.create,
    onSuccess: (created) => {
      invalidateAll();
      setIsNewOpen(false);
      setNewName('');
      setNewError('');
      toast.success('Collection added');
      navigate(`/library/c/${created._id}`);
    },
    onError: (err) => {
      const msg =
        err.response?.data?.errors?.name ||
        err.response?.data?.message ||
        'Failed to create';
      setNewError(msg);
    },
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, name }) => collectionsApi.rename(id, name),
    onSuccess: () => {
      invalidateAll();
      setRenameTarget(null);
      setRenameError('');
      toast.success('Collection renamed');
    },
    onError: (err) => {
      const msg =
        err.response?.data?.errors?.name ||
        err.response?.data?.message ||
        'Failed to rename';
      setRenameError(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (targets) => {
      if (targets.length === 1) {
        return collectionsApi.remove(targets[0]._id);
      }
      return collectionsApi.bulkRemove(targets.map((t) => t._id));
    },
    onSuccess: () => {
      invalidateAll();
      setDeleteTargets(null);
      setConfirmText('');
      exitSelectMode();
      toast.success('Collection deleted');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  const openDelete = (targets) => {
    setMenuId(null);
    setConfirmText('');
    setDeleteTargets(targets);
  };

  const totalDeleteItems = (deleteTargets || []).reduce(
    (sum, t) => sum + (t.itemCount || 0),
    0
  );
  const needsTypeConfirm = totalDeleteItems > 0;
  const requiredPhrase =
    deleteTargets?.length === 1 ? deleteTargets[0].name : 'DELETE';
  const canConfirmDelete =
    !needsTypeConfirm || confirmText.trim() === requiredPhrase;

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        title="Library"
        subtitle="Save your career blocks once and reuse them in any resume."
        actions={
          selectMode ? (
            <>
              <span className="text-sm text-slate-600" aria-live="polite">
                {selectedIds.length} selected
              </span>
              <Button variant="secondary" size="sm" onClick={exitSelectMode}>
                Cancel
              </Button>
              <Button
                variant="dangerOutline"
                size="sm"
                disabled={selectedIds.length === 0}
                onClick={() =>
                  openDelete(
                    collections.filter((c) => selectedIds.includes(c._id))
                  )
                }
              >
                Delete ({selectedIds.length})
              </Button>
            </>
          ) : (
            <>
              {collections.length > 0 && (
                <Button variant="secondary" size="sm" onClick={enterSelectMode}>
                  Select
                </Button>
              )}
              <Button
                onClick={() => {
                  setNewTab(missingStarters.length > 0 ? 'starter' : 'custom');
                  setNewName('');
                  setNewStyle('entries');
                  setNewError('');
                  setIsNewOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                New collection
              </Button>
            </>
          )
        }
      />

      {/* Fixed Personal Details Card */}
      <Link
        to="/library/personal-details"
        className="block bg-white rounded-xl border border-slate-200 p-5 hover:border-slate-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <IdCard className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900">
                Personal details
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {personal.missing && personal.missing.length === 0
                  ? 'All details filled'
                  : `${personal.filled} of ${personal.total} details filled${
                      personal.missing && personal.missing.length > 0
                        ? ` · Missing: ${personal.missing.slice(0, 2).join(', ')}${
                            personal.missing.length > 2
                              ? ` +${personal.missing.length - 2}`
                              : ''
                          }`
                        : ''
                    }`}
              </p>
              <div
                role="progressbar"
                aria-valuenow={personal.filled}
                aria-valuemin={0}
                aria-valuemax={personal.total}
                aria-label="Personal details completion"
                className="mt-2 h-1.5 w-full max-w-xs bg-slate-100 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-slate-900 rounded-full transition-all"
                  style={{
                    width: `${Math.round(
                      ((personal.filled || 0) / (personal.total || 7)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
          <span className="inline-flex items-center justify-center font-medium rounded-lg bg-white text-slate-700 border border-slate-300 text-xs px-2.5 py-1.5 shrink-0">
            Edit
          </span>
        </div>
      </Link>

      {/* Your Collections */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {selectMode && filtered.length > 0 && (
              <input
                type="checkbox"
                checked={
                  filtered.length > 0 && selectedIds.length === filtered.length
                }
                ref={(el) => {
                  if (el) {
                    el.indeterminate =
                      selectedIds.length > 0 &&
                      selectedIds.length < filtered.length;
                  }
                }}
                onChange={() => toggleSelectAll(allFilteredIds)}
                className="rounded border-slate-300 cursor-pointer"
                aria-label="Select all collections"
              />
            )}
            <h2 className="text-sm font-semibold text-slate-900">
              Your collections
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search collections..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-6 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : collections.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No collections yet. Create your own or add a starter.
            </p>
            <Button onClick={() => setIsNewOpen(true)}>
              <Plus className="h-4 w-4" />
              New collection
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No collections match your search
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((col) => (
              <CollectionRow
                key={col._id}
                collection={col}
                selectMode={selectMode}
                checked={selectedIds.includes(col._id)}
                onToggle={() => toggleSelect(col._id)}
                menuOpen={menuId === col._id}
                onToggleMenu={() =>
                  setMenuId((p) => (p === col._id ? null : col._id))
                }
                onRename={() => {
                  setMenuId(null);
                  setRenameTarget(col);
                  setRenameName(col.name);
                  setRenameError('');
                }}
                onDelete={() => openDelete([col])}
              />
            ))}
          </div>
        )}
      </div>

      {/* + New Collection Modal */}
      <Modal
        isOpen={isNewOpen}
        onClose={() => setIsNewOpen(false)}
        title="New collection"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) {
              setNewError('Enter a name');
              return;
            }
            createMutation.mutate({ name: newName.trim(), style: newStyle });
          }}
          noValidate
          className="space-y-4"
        >
          <Input
            label="Name"
            value={newName}
            maxLength={40}
            error={newError}
            onChange={(e) => {
              setNewName(e.target.value);
              if (newError) setNewError('');
            }}
            placeholder="Enter collection name"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsNewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Rename Modal */}
      <Modal
        isOpen={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename collection"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!renameName.trim()) {
              setRenameError('Name is required');
              return;
            }
            renameMutation.mutate({
              id: renameTarget._id,
              name: renameName.trim(),
            });
          }}
          noValidate
          className="space-y-4"
        >
          <Input
            label="Name"
            value={renameName}
            maxLength={40}
            error={renameError}
            onChange={(e) => {
              setRenameName(e.target.value);
              if (renameError) setRenameError('');
            }}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={renameMutation.isPending}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Collection Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteTargets)}
        onClose={() => setDeleteTargets(null)}
        onConfirm={() => deleteMutation.mutate(deleteTargets)}
        title={
          deleteTargets?.length === 1
            ? `Delete "${deleteTargets[0].name}"?`
            : `Delete ${deleteTargets?.length || 0} collections?`
        }
        message={
          deleteTargets?.length === 1
            ? `"${deleteTargets[0].name}" and its ${deleteTargets[0].itemCount || 0} item(s) will be permanently deleted and removed from your resumes.`
            : `${deleteTargets?.length || 0} collection(s) and all their items will be permanently deleted and removed from your resumes.`
        }
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </PageContainer>
  );
}
