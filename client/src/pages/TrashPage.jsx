import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { resumeApi } from '../api/resumeApi';
import { formatLastEdited, formatFullDateTime } from '../utils/formatLastEdited';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import PageContainer from '../components/PageContainer';
import PageHeader from '../components/PageHeader';
import { formatCount } from '../constants/starterCollections';
import { useSelectMode } from '../utils/useSelectMode';

function getDaysLeft(dateStr) {
  const diffDays = Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.max(0, 30 - diffDays);
}

export default function TrashPage() {
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const {
    selectMode,
    selectedIds,
    enterSelectMode,
    exitSelectMode,
    toggleSelect,
    selectButtonRef,
  } = useSelectMode();
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  const { data: resumes = [], isLoading } = useQuery({
    queryKey: ['resumes-trash'],
    queryFn: resumeApi.getTrash,
  });

  const restoreMutation = useMutation({
    mutationFn: resumeApi.restore,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes-trash'] });
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      toast.success('Restored');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to restore'),
  });

  const permanentDeleteMutation = useMutation({
    mutationFn: resumeApi.permanentDelete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes-trash'] });
      setDeleteTarget(null);
      toast.success('Resume deleted forever');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });

  const emptyTrashMutation = useMutation({
    mutationFn: resumeApi.emptyTrash,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes-trash'] });
      setConfirmEmpty(false);
      toast.success('Trash emptied');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to empty trash'),
  });

  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    try {
      await Promise.all(selectedIds.map((id) => resumeApi.permanentDelete(id)));
      queryClient.invalidateQueries({ queryKey: ['resumes-trash'] });
      toast.success(`Deleted ${formatCount(selectedIds.length, 'resume', 'resumes')} forever`);
      exitSelectMode();
      setConfirmBulkDelete(false);
    } catch {
      toast.error('Failed to delete some resumes');
    } finally {
      setIsBulkDeleting(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Trash"
        subtitle="Items are deleted forever after 30 days."
        actions={
          resumes.length > 0 &&
          (selectMode ? (
            <>
              <span key="count" className="text-sm text-slate-600" aria-live="polite">
                {selectedIds.length} selected
              </span>
              <Button key="cancel" variant="secondary" size="sm" onClick={exitSelectMode}>
                Cancel
              </Button>
              <Button
                key="delete"
                variant="dangerOutline"
                size="sm"
                disabled={selectedIds.length === 0}
                onClick={() => setConfirmBulkDelete(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete forever ({selectedIds.length})
              </Button>
            </>
          ) : (
            <>
              <Button key="select" ref={selectButtonRef} variant="secondary" size="sm" onClick={enterSelectMode}>
                Select
              </Button>
              <Button
                key="empty"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmEmpty(true)}
              >
                Empty trash
              </Button>
            </>
          ))
        }
      />

      {isLoading ? (
        <div className="mt-6 text-sm text-slate-500">Loading trash...</div>
      ) : resumes.length === 0 ? (
        <div className="mt-6 bg-white rounded-xl border border-slate-200 p-10 text-center">
          <Trash2 className="h-10 w-10 text-slate-300 mx-auto" />
          <p className="mt-3 text-sm font-medium text-slate-900">Trash is empty</p>
          <p className="mt-1 text-sm text-slate-500">Deleted items stay here for 30 days.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {resumes.map((r) => (
            <div
              key={r._id}
              className="bg-white rounded-xl border border-slate-200 px-5 py-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                {selectMode && (
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(r._id)}
                    onChange={() => toggleSelect(r._id)}
                    className="rounded border-slate-300 cursor-pointer shrink-0"
                  />
                )}
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{r.title}</h2>
                  <p
                    className="text-xs text-slate-500 mt-0.5"
                    title={formatFullDateTime(r.deletedAt)}
                  >
                    {formatLastEdited(r.deletedAt, 'Deleted')} · {getDaysLeft(r.deletedAt)} days left
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => restoreMutation.mutate(r._id)}
                  disabled={restoreMutation.isPending}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </Button>
                <Button
                  size="sm"
                  variant="dangerOutline"
                  onClick={() => setDeleteTarget(r)}
                >
                  Delete forever
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => permanentDeleteMutation.mutate(deleteTarget._id)}
        title="Delete forever?"
        message="This cannot be undone."
        confirmLabel="Delete forever"
        variant="danger"
        isLoading={permanentDeleteMutation.isPending}
      />

      <ConfirmDialog
        isOpen={confirmEmpty}
        onClose={() => setConfirmEmpty(false)}
        onConfirm={() => emptyTrashMutation.mutate()}
        title="Empty trash?"
        message="All trashed resumes will be permanently deleted. This cannot be undone."
        confirmLabel="Empty trash"
        variant="danger"
        isLoading={emptyTrashMutation.isPending}
      />

      <ConfirmDialog
        isOpen={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={handleBulkDelete}
        title="Delete selected forever?"
        message={`${formatCount(selectedIds.length, 'resume', 'resumes')} will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete forever"
        variant="danger"
        isLoading={isBulkDeleting}
      />
    </PageContainer>
  );
}
