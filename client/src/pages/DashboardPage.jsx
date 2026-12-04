import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Copy, Trash2, Pencil, FileText, List, LayoutGrid, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { resumeApi } from '../api/resumeApi';
import { formatLastEdited, formatFullDateTime } from '../utils/formatLastEdited';
import DataTable from '../components/DataTable';
import Button from '../components/Button';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [createError, setCreateError] = useState('');
  const createInputRef = useRef(null);
  const [renaming, setRenaming] = useState(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [renameError, setRenameError] = useState('');
  const renameInputRef = useRef(null);

  const [copyTarget, setCopyTarget] = useState(null);
  const [copyTitle, setCopyTitle] = useState('');
  const [copyError, setCopyError] = useState('');
  const copyInputRef = useRef(null);

  const [trashTarget, setTrashTarget] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmBulkTrash, setConfirmBulkTrash] = useState(false);
  const [isBulkTrashing, setIsBulkTrashing] = useState(false);
  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('resumeViewMode') || 'list'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [, setTick] = useState(0);

  const changeViewMode = (mode) => {
    setViewMode(mode);
    localStorage.setItem('resumeViewMode', mode);
  };

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  const { data: resumes = [], isLoading } = useQuery({
    queryKey: ['resumes'],
    queryFn: resumeApi.getAll,
  });

  useEffect(() => {
    if (isCreateOpen && createInputRef.current) {
      createInputRef.current.focus();
    }
  }, [isCreateOpen]);

  useEffect(() => {
    if (renaming && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renaming]);

  useEffect(() => {
    if (copyTarget && copyInputRef.current) {
      copyInputRef.current.focus();
      copyInputRef.current.select();
    }
  }, [copyTarget]);

  const createMutation = useMutation({
    mutationFn: resumeApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      setIsCreateOpen(false);
      setNewTitle('');
      toast.success('Resume created');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create'),
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, title }) => resumeApi.update(id, { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      setRenaming(null);
      toast.success('Resume renamed');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to rename'),
  });

  const duplicateMutation = useMutation({
    mutationFn: ({ id, title }) => resumeApi.duplicate(id, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      setCopyTarget(null);
      toast.success('Resume copied');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to copy'),
  });

  const restoreMutation = useMutation({
    mutationFn: resumeApi.restore,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      queryClient.invalidateQueries({ queryKey: ['resumes-trash'] });
      toast.success('Restored');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to restore'),
  });

  const trashMutation = useMutation({
    mutationFn: resumeApi.remove,
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      queryClient.invalidateQueries({ queryKey: ['resumes-trash'] });
      setTrashTarget(null);
      toast(
        (t) => (
          <div className="flex items-center gap-3 text-sm">
            <span>Moved to trash</span>
            <button
              type="button"
              onClick={() => {
                toast.dismiss(t.id);
                restoreMutation.mutate(deletedId);
              }}
              className="font-semibold text-slate-900 underline cursor-pointer"
            >
              Undo
            </button>
          </div>
        ),
        { duration: 5000 }
      );
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to move to trash'),
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setCreateError('Please enter a name');
      return;
    }
    setCreateError('');
    createMutation.mutate({ title: newTitle.trim() });
  };

  const handleRename = (e) => {
    e.preventDefault();
    if (!renaming) return;
    if (!renameTitle.trim()) {
      setRenameError('Please enter a name');
      return;
    }
    setRenameError('');
    renameMutation.mutate({ id: renaming._id, title: renameTitle.trim() });
  };

  const openCopyModal = (r) => {
    setCopyTarget(r);
    setCopyTitle(`${r.title} (Copy)`);
    setCopyError('');
  };

  const handleCopy = (e) => {
    e.preventDefault();
    if (!copyTarget) return;
    if (!copyTitle.trim()) {
      setCopyError('Please enter a name');
      return;
    }
    setCopyError('');
    duplicateMutation.mutate({ id: copyTarget._id, title: copyTitle.trim() });
  };

  const filteredResumes = resumes.filter((r) =>
    r.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredResumes.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredResumes.map((r) => r._id));
    }
  };

  const handleBulkTrash = async () => {
    setIsBulkTrashing(true);
    try {
      await Promise.all(selectedIds.map((id) => resumeApi.remove(id)));
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      queryClient.invalidateQueries({ queryKey: ['resumes-trash'] });
      toast.success(`Moved ${selectedIds.length} resume(s) to trash`);
      setSelectedIds([]);
      setSelectMode(false);
      setConfirmBulkTrash(false);
    } catch {
      toast.error('Failed to move some resumes to trash');
    } finally {
      setIsBulkTrashing(false);
    }
  };

  const getTimePrefix = (r) =>
    r.updatedAt &&
    r.createdAt &&
    new Date(r.updatedAt).getTime() - new Date(r.createdAt).getTime() > 1000
      ? 'Edited'
      : 'Created';

  const listColumns = [
    ...(selectMode
      ? [
          {
            key: 'select',
            label: (
              <input
                type="checkbox"
                checked={
                  filteredResumes.length > 0 &&
                  selectedIds.length === filteredResumes.length
                }
                onChange={toggleSelectAll}
                className="rounded border-slate-300 cursor-pointer"
                aria-label="Select all"
              />
            ),
            className: 'w-10',
            render: (r) => (
              <input
                type="checkbox"
                checked={selectedIds.includes(r._id)}
                onChange={() => toggleSelect(r._id)}
                className="rounded border-slate-300 cursor-pointer"
                aria-label={`Select ${r.title}`}
              />
            ),
          },
        ]
      : []),
    {
      key: 'title',
      label: 'Title',
      sortable: true,
      sortValue: (r) => r.title.toLowerCase(),
      render: (r) => (
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-400 shrink-0" />
          <Link
            to={`/resumes/${r._id}`}
            className="font-medium text-slate-900 hover:underline focus:outline-none focus:ring-2 focus:ring-slate-900 rounded"
          >
            {r.title}
          </Link>
        </div>
      ),
    },
    {
      key: 'updatedAt',
      label: 'Last modified',
      render: (r) => (
        <span
          className="text-xs text-slate-500"
          title={formatFullDateTime(r.updatedAt)}
        >
          {formatLastEdited(r.updatedAt, getTimePrefix(r))}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      className: 'text-right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            to={`/resumes/${r._id}`}
            className="inline-flex items-center justify-center font-medium rounded-lg transition-colors bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 text-xs px-2.5 py-1 mr-1"
          >
            Open Editor
          </Link>
          <button
            type="button"
            title="Rename"
            onClick={() => {
              setRenaming(r);
              setRenameTitle(r.title);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Copy"
            onClick={() => openCopyModal(r)}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <Copy className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Move to trash"
            onClick={() => setTrashTarget(r)}
            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Resumes</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => changeViewMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => changeViewMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
          </div>
          {resumes.length > 0 && (
            selectMode ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSelectMode(false);
                    setSelectedIds([]);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={selectedIds.length === 0}
                  onClick={() => setConfirmBulkTrash(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete ({selectedIds.length})
                </Button>
              </>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSelectMode(true);
                  setSelectedIds([]);
                }}
              >
                Select
              </Button>
            )
          )}
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Resume
          </Button>
        </div>
      </div>

      {resumes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search resumes..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
          <span className="text-xs text-slate-500">
            Showing {filteredResumes.length} of {resumes.length} resumes
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading resumes...</div>
      ) : resumes.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-10 text-center">
          <FileText className="h-10 w-10 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm text-slate-600">
            No resumes yet. Create your first resume to start assembling blocks.
          </p>
          <Button className="mt-4" onClick={() => setIsCreateOpen(true)}>
            Create Resume
          </Button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="mt-4">
          <DataTable
            data={filteredResumes}
            columns={listColumns}
            emptyText="No resumes match your search"
          />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredResumes.map((r) => (
            <div
              key={r._id}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-slate-900 font-semibold">
                  {selectMode && (
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(r._id)}
                      onChange={() => toggleSelect(r._id)}
                      className="rounded border-slate-300 cursor-pointer shrink-0"
                    />
                  )}
                  <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                  <Link
                    to={`/resumes/${r._id}`}
                    className="truncate hover:underline focus:outline-none focus:ring-2 focus:ring-slate-900 rounded"
                  >
                    {r.title}
                  </Link>
                </div>
                <p
                  className="mt-2 text-xs text-slate-500"
                  title={formatFullDateTime(r.updatedAt)}
                >
                  {formatLastEdited(
                    r.updatedAt,
                    r.updatedAt &&
                      r.createdAt &&
                      new Date(r.updatedAt).getTime() -
                        new Date(r.createdAt).getTime() >
                        1000
                      ? 'Edited'
                      : 'Created'
                  )}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/resumes/${r._id}`}
                  className="inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-slate-400 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 text-xs px-2.5 py-1.5"
                >
                  Open Editor
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Rename"
                    onClick={() => {
                      setRenaming(r);
                      setRenameTitle(r.title);
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Copy"
                    onClick={() => openCopyModal(r)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Move to trash"
                    onClick={() => setTrashTarget(r)}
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

      <Modal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setCreateError('');
        }}
        title="New Resume"
      >
        <form onSubmit={handleCreate} noValidate className="space-y-4">
          <Input
            ref={createInputRef}
            label="Resume Title"
            value={newTitle}
            error={createError}
            onChange={(e) => {
              setNewTitle(e.target.value);
              if (createError) setCreateError('');
            }}
            placeholder="Enter resume title"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setIsCreateOpen(false);
                setCreateError('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(renaming)}
        onClose={() => {
          setRenaming(null);
          setRenameError('');
        }}
        title="Rename Resume"
      >
        <form onSubmit={handleRename} noValidate className="space-y-4">
          <Input
            ref={renameInputRef}
            label="Resume Title"
            value={renameTitle}
            error={renameError}
            onChange={(e) => {
              setRenameTitle(e.target.value);
              if (renameError) setRenameError('');
            }}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setRenaming(null);
                setRenameError('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                renameMutation.isPending ||
                renameTitle.trim() === (renaming?.title || '').trim()
              }
            >
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(copyTarget)}
        onClose={() => {
          setCopyTarget(null);
          setCopyError('');
        }}
        title="Copy resume"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCopy} noValidate className="space-y-4">
          <Input
            ref={copyInputRef}
            label="New name"
            value={copyTitle}
            error={copyError}
            onChange={(e) => {
              setCopyTitle(e.target.value);
              if (copyError) setCopyError('');
            }}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setCopyTarget(null);
                setCopyError('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={duplicateMutation.isPending}
            >
              {duplicateMutation.isPending ? 'Copying...' : 'Copy'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(trashTarget)}
        onClose={() => setTrashTarget(null)}
        onConfirm={() => trashMutation.mutate(trashTarget._id)}
        title="Move to trash?"
        message={`${trashTarget?.title} will be moved to Trash. You can restore it later.`}
        confirmLabel="Move to trash"
        variant="danger"
        isLoading={trashMutation.isPending}
      />

      <ConfirmDialog
        isOpen={confirmBulkTrash}
        onClose={() => setConfirmBulkTrash(false)}
        onConfirm={handleBulkTrash}
        title="Move selected to trash?"
        message={`${selectedIds.length} resume(s) will be moved to Trash. You can restore them later.`}
        confirmLabel="Move to trash"
        variant="danger"
        isLoading={isBulkTrashing}
      />
    </div>
  );
}
