import React, { useEffect, useState } from 'react';
import { AlertCircle, Save, X } from 'lucide-react';
import { useStore } from '../../store';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';

export const emptyKarigar = { id: null, name: '', mobile: '', rate: '', pieceRate: '', status: 'Working' };

// Add / Edit worker (karigar). Rates are Admin only.
export default function KarigarModal({ isOpen, initial, onClose, onSaved }) {
  const { isAdmin, actions } = useStore();
  const [form, setForm] = useState(emptyKarigar);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(initial || emptyKarigar);
      setError('');
    }
  }, [isOpen, initial]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = actions.saveKarigar(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSaved?.(res.id, !form.id);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={form.id ? 'Edit Karigar Details' : 'Add New Karigar'}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Karigar Name"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Example: Rameshbhai Rathod"
        />
        <Input
          label="Mobile Number"
          value={form.mobile}
          onChange={(e) => setForm({ ...form, mobile: e.target.value })}
          placeholder="Optional mobile number"
        />
        {isAdmin && (
          <>
            <Input
              label="Per Meter Rate (₹)"
              type="number"
              step="0.01"
              min="0"
              value={form.rate}
              onChange={(e) => setForm({ ...form, rate: e.target.value })}
              placeholder="Example: 8.50"
              helper="Old saved entries keep their original rate"
            />
            <Input
              label="Rate per Saree Piece (₹)"
              type="number"
              step="0.01"
              min="0"
              value={form.pieceRate}
              onChange={(e) => setForm({ ...form, pieceRate: e.target.value })}
              placeholder="Optional (Example: 12)"
              helper="Only needed if this worker makes sarees"
            />
          </>
        )}
        {form.id && isAdmin && (
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            placeholder=""
            options={['Working', 'Left']}
          />
        )}
        {error && (
          <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" icon={X} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon={Save}>
            Save Karigar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
