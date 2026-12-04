import { useEffect, useRef } from 'react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  variant = 'danger',
  isLoading = false,
  defaultFocus = 'confirm',
}) {
  const confirmRef = useRef(null);
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    if (defaultFocus === 'cancel' && cancelRef.current) {
      cancelRef.current.focus();
    } else if (confirmRef.current) {
      confirmRef.current.focus();
    }
  }, [isOpen, defaultFocus]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-slate-600">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button
          ref={cancelRef}
          variant="secondary"
          onClick={onClose}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button
          ref={confirmRef}
          variant={variant}
          onClick={onConfirm}
          disabled={isLoading}
        >
          {isLoading ? 'Please wait...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
