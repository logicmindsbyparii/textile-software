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
      <div className="flex flex-col gap-5">
        <div className="flex items-start gap-4 p-4 rounded border-2 border-danger bg-bg">
          <AlertTriangle className="w-8 h-8 text-danger flex-shrink-0 mt-0.5" />
          <p className="text-base font-bold text-text-main leading-relaxed">{message}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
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
