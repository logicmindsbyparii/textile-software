import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Removal',
  message = 'Are you sure you want to remove this? Stock will also change.',
  confirmLabel = 'Yes, Remove',
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-lg">
      <div className="flex flex-col gap-3.5">
        <div className="flex items-start gap-3 p-3 rounded border border-danger/25 bg-danger/5">
          <AlertTriangle className="w-6 h-6 text-danger flex-shrink-0 mt-0.5" />
          <p className="text-sm font-semibold text-text-main leading-relaxed">{message}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" icon={X} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            icon={Trash2}
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
