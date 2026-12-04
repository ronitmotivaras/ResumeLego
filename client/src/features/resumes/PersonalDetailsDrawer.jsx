import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import PersonalDetailsForm from '../../components/PersonalDetailsForm';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function PersonalDetailsDrawer({ isOpen, onClose, resumeId }) {
  const queryClient = useQueryClient();
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  if (!isOpen) return null;

  const attemptClose = () => {
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={attemptClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Personal Details
          </h2>
          <button
            type="button"
            onClick={attemptClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <PersonalDetailsForm
            onDirtyChange={setIsDirty}
            onCancel={attemptClose}
            onSaved={() => {
              queryClient.invalidateQueries({ queryKey: ['resume-full', resumeId] });
              onClose();
            }}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          setIsDirty(false);
          onClose();
        }}
        title="Discard changes?"
        message="You have unsaved edits in Personal Details. If you leave now, they will be lost."
        confirmLabel="Discard changes"
        variant="danger"
        defaultFocus="cancel"
      />
    </div>
  );
}
