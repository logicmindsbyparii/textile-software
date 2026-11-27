import React, { useState } from 'react';
import { HelpCircle, Check } from 'lucide-react';
import Button from './Button';
import Modal from './Modal';

export default function HelpButton({ title = 'How to use this page', lines = [] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="soft"
        icon={HelpCircle}
        onClick={() => setOpen(true)}
        className="no-print"
      >
        ? Help
      </Button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={title}
        maxWidth="max-w-lg"
      >
        <div className="flex flex-col gap-4">
          <div className="bg-bg border border-border rounded p-4 space-y-2.5">
            {lines.map((line, i) => (
              <p key={i} className="text-base font-medium text-text-main leading-relaxed">
                {line}
              </p>
            ))}
          </div>
          <div className="flex justify-end">
            <Button icon={Check} onClick={() => setOpen(false)}>
              Got it
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
