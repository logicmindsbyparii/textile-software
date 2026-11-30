import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Download,
  Edit3,
  KeyRound,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmDialog from '../components/ConfirmDialog';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import Modal from '../components/Modal';
import RowActionsMenu from '../components/RowActionsMenu';
import Select from '../components/Select';
import Table from '../components/Table';

export default function Settings() {
  const {
    state,
    actions,
    exportBackupJson,
    restoreBackupJson,
    clearDemoDataAndStartFresh,
    loadSampleDemoData,
    showToast,
  } = useStore();

  const fileInputRef = useRef(null);

  const [creditDays, setCreditDays] = useState(String(state.settings?.creditDays ?? 30));

  // Users Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState({ id: null, name: '', pin: '', role: 'supervisor' });
  const [userError, setUserError] = useState('');

  // Supervisor Backdate Days
  const [backdateDays, setBackdateDays] = useState(
    String(state.settings?.supervisorBackdateDays ?? 2)
  );

  // Factories (company details printed on Delivery Challan)
  const emptyFactory = { id: null, name: '', tagline: '', address: '', gst: '', pan: '', phone: '', terms: '', status: 'Active' };
  const [factoryModalOpen, setFactoryModalOpen] = useState(false);
  const [factoryForm, setFactoryForm] = useState(emptyFactory);
  const [factoryError, setFactoryError] = useState('');
  const [deleteFactoryTarget, setDeleteFactoryTarget] = useState(null);
  const openFactoryModal = (f) => {
    setFactoryError('');
    setFactoryForm(f ? { ...emptyFactory, ...f } : emptyFactory);
    setFactoryModalOpen(true);
  };
  const handleSaveFactory = (e) => {
    e.preventDefault();
    setFactoryError('');
    const res = actions.saveFactory(factoryForm);
    if (!res.ok) {
      setFactoryError(res.error);
      return;
    }
    setFactoryModalOpen(false);
  };

  // Confirmations
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);

  const handleSaveCreditDays = (e) => {
    e.preventDefault();
    const days = Math.round(Number(creditDays));
    if (!Number.isFinite(days) || days < 0 || days > 365) {
      showToast('Credit days must be between 0 and 365.', 'danger');
      return;
    }
    actions.updateSettings({ creditDays: days });
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    setUserError('');
    const res = actions.saveUser(userForm);
    if (!res.ok) {
      setUserError(res.error);
      return;
    }
    setUserModalOpen(false);
  };

  const handleSaveBackdateDays = (e) => {
    e.preventDefault();
    actions.updateSettings({ supervisorBackdateDays: Number(backdateDays) });
  };

  // Default warping rate per meter (used when making a Warping Bill)
  const [warpRate, setWarpRate] = useState(String(state.settings?.warpingRatePerMeter ?? ''));
  const handleSaveWarpRate = (e) => {
    e.preventDefault();
    const res = actions.updateSettings({ warpingRatePerMeter: warpRate === '' ? 0 : Number(warpRate) });
    if (res && !res.ok) showToast(res.error, 'danger');
  };

  const handleDownloadBackup = () => {
    const content = exportBackupJson();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tanabana-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded');
  };

  const handleUploadBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const res = restoreBackupJson(ev.target?.result);
      if (!res.ok) {
        showToast(res.error, 'danger');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Settings</h1>
          <p className="text-sm font-medium text-text-muted mt-0.5">
            Manage user PINs, supervisor rules, and factory backups
          </p>
        </div>
        <HelpButton
          title="Settings Page Help"
          lines={[
            '1. Set the Warping rate and Credit days (used for overdue collection).',
            '2. Add Supervisors or change 4-digit login PINs for Admin and Supervisors.',
            '3. Download JSON backup regularly so your browser data is always safe.',
          ]}
        />
      </div>

      {/* Users & PINs */}
      <Card
        title="Users and 4-Digit PINs"
        subtitle="Add Supervisors or change login PINs"
        rightAction={
          <Button
            size="sm"
            icon={UserPlus}
            onClick={() => {
              setUserError('');
              setUserForm({ id: null, name: '', pin: '', role: 'supervisor' });
              setUserModalOpen(true);
            }}
          >
            Add Supervisor
          </Button>
        }
      >
        <Table
          columns={[
            { key: 'name', label: 'Name', render: (r) => <span className="font-bold">{r.name}</span> },
            {
              key: 'role',
              label: 'Role',
              render: (r) => (
                <span
                  className={`inline-block px-3 py-1 rounded text-sm font-extrabold border ${
                    r.role === 'admin'
                      ? 'border-primary text-primary bg-primary-light'
                      : 'border-accent text-accent bg-bg'
                  }`}
                >
                  {r.role === 'admin' ? 'Admin (Owner)' : 'Supervisor'}
                </span>
              ),
            },
            {
              key: 'pin',
              label: 'PIN',
              render: (r) => <span className="font-extrabold tracking-widest">{r.pin}</span>,
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'center',
              render: (r) => (
                <RowActionsMenu
                  ariaLabel={`Actions for user ${r.name}`}
                  items={[
                    {
                      label: 'Edit / PIN',
                      icon: KeyRound,
                      onClick: () => {
                        setUserError('');
                        setUserForm({ id: r.id, name: r.name, pin: r.pin, role: r.role });
                        setUserModalOpen(true);
                      },
                    },
                    r.role !== 'admin' && {
                      label: 'Remove',
                      icon: Trash2,
                      tone: 'danger',
                      onClick: () => setDeleteUserTarget(r),
                    },
                  ]}
                />
              ),
            },
          ]}
          data={state.users || []}
        />
      </Card>

      {/* Factories */}
      <Card
        title="Factories"
        subtitle="Company details printed on Delivery Challan (name, address, GST, PAN)"
        rightAction={
          <Button size="sm" icon={Building2} onClick={() => openFactoryModal(null)}>
            Add Factory
          </Button>
        }
      >
        <Table
          columns={[
            { key: 'name', label: 'Factory / Company', render: (r) => <span className="font-bold">{r.name}</span> },
            { key: 'address', label: 'Address', render: (r) => r.address || '-' },
            { key: 'gst', label: 'GST No', render: (r) => <span className="whitespace-nowrap">{r.gst || '-'}</span> },
            { key: 'pan', label: 'PAN No', render: (r) => <span className="whitespace-nowrap">{r.pan || '-'}</span> },
            {
              key: 'challans',
              label: 'Delivery Challans',
              align: 'right',
              render: (r) => (state.deliveryChallans || []).filter((c) => c.factoryId === r.id).length,
            },
            {
              key: 'status',
              label: 'Status',
              render: (r) => (
                <span
                  className={`inline-block px-3 py-1 rounded text-sm font-extrabold border ${
                    r.status === 'Inactive' ? 'border-border text-text-muted bg-bg' : 'border-primary text-primary bg-primary-light'
                  }`}
                >
                  {r.status === 'Inactive' ? 'Inactive' : 'Active'}
                </span>
              ),
            },
            {
              key: 'actions',
              label: 'Actions',
              align: 'center',
              render: (r) => (
                <RowActionsMenu
                  ariaLabel={`Actions for factory ${r.name}`}
                  items={[
                    { label: 'Edit', icon: Edit3, onClick: () => openFactoryModal(r) },
                    { label: 'Remove', icon: Trash2, tone: 'danger', onClick: () => setDeleteFactoryTarget(r) },
                  ]}
                />
              ),
            },
          ]}
          data={state.factories || []}
          emptyMessage="No factory added yet. Add one to start making Delivery Challans."
          emptyActionLabel="Add first factory"
          onEmptyAction={() => openFactoryModal(null)}
        />
      </Card>

      {/* Supervisor Date Limit + Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card
          title="Supervisor Backdate Limit"
          subtitle="How many past days a Supervisor can enter or edit"
        >
          <form onSubmit={handleSaveBackdateDays} className="flex flex-wrap items-end gap-3">
            <Input
              label="Days a Supervisor can go back"
              type="number"
              min="0"
              max="30"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={backdateDays}
              onChange={(e) => setBackdateDays(e.target.value)}
              helper="Default is 2 days. Set 0 for today only."
            />
            <div className="pb-5">
              <Button type="submit" icon={Save}>
                Save Rule
              </Button>
            </div>
          </form>
        </Card>

        <Card
          title="Warping Rate"
          subtitle="Default rate per meter filled in Daily Beam Entry"
        >
          <form onSubmit={handleSaveWarpRate} className="flex flex-wrap items-end gap-3">
            <Input
              label="Rate per Meter (₹)"
              type="number"
              step="0.01"
              min="0"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={warpRate}
              onChange={(e) => setWarpRate(e.target.value)}
              helper="Old bills keep their own saved rate"
            />
            <div className="pb-5">
              <Button type="submit" icon={Save}>
                Save Rate
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Credit Days" subtitle="Maal bills become overdue after these many days">
          <form onSubmit={handleSaveCreditDays} className="flex flex-wrap items-end gap-3">
            <Input
              label="Days to pay"
              type="number"
              min="0"
              max="365"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={creditDays}
              onChange={(e) => setCreditDays(e.target.value)}
              helper="Due date = challan / bill date + these days. Yarn bills use their own Due Date if given."
            />
            <div className="pb-5">
              <Button type="submit" icon={Save}>
                Save Days
              </Button>
            </div>
          </form>
        </Card>

        <Card
          title="Backup and Fresh Start"
          subtitle="Save your data file to computer or reset demo data"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button variant="primary" icon={Download} onClick={handleDownloadBackup}>
                Download JSON Backup
              </Button>
              <Button
                variant="secondary"
                icon={Upload}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload JSON Backup
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleUploadBackup}
                className="hidden"
              />
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap gap-3">
              <Button
                variant="danger"
                icon={Trash2}
                onClick={() => setConfirmClearOpen(true)}
              >
                Clear demo data and start fresh
              </Button>
              <Button
                variant="soft"
                icon={RotateCcw}
                onClick={loadSampleDemoData}
              >
                Reload Sample Demo Data
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Add / Edit User Modal */}
      <Modal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={userForm.id ? 'Edit User / Change PIN' : 'Add New Supervisor'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={userForm.name}
            onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
            placeholder="Example: Bharatbhai (Supervisor)"
          />
          <Input
            label="4-Digit PIN"
            required
            maxLength={4}
            value={userForm.pin}
            onChange={(e) =>
              setUserForm({ ...userForm, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })
            }
            placeholder="4 digits (e.g. 2222)"
            helper="Used to login on the PIN keypad"
          />
          {userError && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{userError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setUserModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Save}>
              Save User
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Factory Modal */}
      <Modal
        isOpen={factoryModalOpen}
        onClose={() => setFactoryModalOpen(false)}
        title={factoryForm.id ? 'Edit Factory' : 'Add Factory'}
        subtitle="These details print at the top of the Delivery Challan"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveFactory} className="space-y-4">
          <Input
            label="Factory / Company Name"
            required
            value={factoryForm.name}
            onChange={(e) => setFactoryForm({ ...factoryForm, name: e.target.value })}
            placeholder="Example: Dream Tex"
          />
          <Input
            label="Top Line (optional)"
            value={factoryForm.tagline}
            onChange={(e) => setFactoryForm({ ...factoryForm, tagline: e.target.value })}
            placeholder="Example: || Shree Ganeshay Namah ||"
            helper="Printed in small text above the company name"
          />
          <Input
            label="Address"
            value={factoryForm.address}
            onChange={(e) => setFactoryForm({ ...factoryForm, address: e.target.value })}
            placeholder="Example: Plot 12, GIDC Sachin, Surat - 394230"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="GST No"
              value={factoryForm.gst}
              onChange={(e) => setFactoryForm({ ...factoryForm, gst: e.target.value.toUpperCase() })}
              placeholder="24ABCDE1234F1Z5"
            />
            <Input
              label="PAN No"
              value={factoryForm.pan}
              onChange={(e) => setFactoryForm({ ...factoryForm, pan: e.target.value.toUpperCase() })}
              placeholder="ABCDE1234F"
            />
          </div>
          <Input
            label="Phones"
            value={factoryForm.phone}
            onChange={(e) => setFactoryForm({ ...factoryForm, phone: e.target.value })}
            placeholder="Example: +91 98765 43210"
            helper="Printed on the Tax Invoice (Challan Bill)"
          />
          <div className="flex flex-col gap-1">
            <label htmlFor="factory-terms" className="text-xs sm:text-sm font-semibold text-text-main">
              Bill Terms
            </label>
            <textarea
              id="factory-terms"
              rows={3}
              value={factoryForm.terms}
              onChange={(e) => setFactoryForm({ ...factoryForm, terms: e.target.value })}
              placeholder={'(1) No claim will be entertained after 7 days from the date of invoice.\n(2) Goods once sold will not be taken back.\n(3) Subject to Surat Jurisdiction only.'}
              className="w-full min-h-[70px] px-3 py-1.5 rounded border text-sm font-medium text-text-main placeholder:text-text-muted/70 bg-surface border-border shadow-xs hover:border-border-strong"
            />
            <p className="text-xs font-medium text-text-muted">Printed under TERMS on the Tax Invoice. Leave blank to hide.</p>
          </div>
          <Select
            label="Status"
            value={factoryForm.status}
            onChange={(e) => setFactoryForm({ ...factoryForm, status: e.target.value })}
            placeholder=""
            options={['Active', 'Inactive']}
            helper="Inactive factories are hidden when making a new Delivery Challan"
          />
          {factoryError && (
            <div className="p-3 rounded border-2 border-danger bg-bg text-danger text-base font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{factoryError}</span>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" icon={X} onClick={() => setFactoryModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" icon={Save}>
              Save Factory
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Factory */}
      <ConfirmDialog
        isOpen={Boolean(deleteFactoryTarget)}
        onClose={() => setDeleteFactoryTarget(null)}
        title="Remove Factory?"
        message={`Are you sure you want to remove ${deleteFactoryTarget?.name || 'this factory'}?`}
        onConfirm={() => {
          if (!deleteFactoryTarget) return;
          const res = actions.deleteFactory(deleteFactoryTarget.id);
          if (res && !res.ok) showToast(res.error, 'danger');
        }}
      />

      {/* Confirm Clear Demo Data */}
      <ConfirmDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear Demo Data & Start Fresh?"
        message="Are you sure you want to remove all yarn bills, karigar entries, orders, and parties? Your Admin & Supervisor login PINs will stay."
        confirmLabel="Yes, Clear All Data"
        onConfirm={clearDemoDataAndStartFresh}
      />

      {/* Confirm Delete Supervisor */}
      <ConfirmDialog
        isOpen={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        title="Remove Supervisor?"
        message={`Are you sure you want to remove ${deleteUserTarget?.name || 'this user'}?`}
        onConfirm={() => {
          if (deleteUserTarget) actions.deleteUser(deleteUserTarget.id);
        }}
      />
    </div>
  );
}
