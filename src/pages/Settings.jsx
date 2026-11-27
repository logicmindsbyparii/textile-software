import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  Edit3,
  KeyRound,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { MACHINE_TYPES } from '../store/selectors';
import Button from '../components/Button';
import Card from '../components/Card';
import ConfirmDialog from '../components/ConfirmDialog';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import Modal from '../components/Modal';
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

  // Qualities state
  const [newYarnQuality, setNewYarnQuality] = useState('');
  const [newClothQuality, setNewClothQuality] = useState('');
  const [newSareeQuality, setNewSareeQuality] = useState('');
  const [creditDays, setCreditDays] = useState(String(state.settings?.creditDays ?? 30));
  const [editingQuality, setEditingQuality] = useState(null); // { type: 'yarn' | 'cloth', oldName, newName }

  // Users Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState({ id: null, name: '', pin: '', role: 'supervisor' });
  const [userError, setUserError] = useState('');

  // Supervisor Backdate Days
  const [backdateDays, setBackdateDays] = useState(
    String(state.settings?.supervisorBackdateDays ?? 2)
  );

  // Confirmations
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);

  const handleAddYarnQuality = (e) => {
    e.preventDefault();
    const res = actions.addYarnQuality(newYarnQuality);
    if (!res.ok) {
      showToast(res.error, 'danger');
      return;
    }
    setNewYarnQuality('');
  };

  const handleAddClothQuality = (e) => {
    e.preventDefault();
    const res = actions.addClothQuality(newClothQuality);
    if (!res.ok) {
      showToast(res.error, 'danger');
      return;
    }
    setNewClothQuality('');
  };

  const handleAddSareeQuality = (e) => {
    e.preventDefault();
    const res = actions.addSareeQuality(newSareeQuality);
    if (!res.ok) {
      showToast(res.error, 'danger');
      return;
    }
    setNewSareeQuality('');
  };

  const handleSaveCreditDays = (e) => {
    e.preventDefault();
    const days = Math.round(Number(creditDays));
    if (!Number.isFinite(days) || days < 0 || days > 365) {
      showToast('Credit days must be between 0 and 365.', 'danger');
      return;
    }
    actions.updateSettings({ creditDays: days });
  };

  const handleSaveRenameQuality = (e) => {
    e.preventDefault();
    if (!editingQuality) return;
    const res =
      editingQuality.type === 'yarn'
        ? actions.renameYarnQuality(editingQuality.oldName, editingQuality.newName)
        : editingQuality.type === 'saree'
        ? actions.renameSareeQuality(editingQuality.oldName, editingQuality.newName)
        : actions.renameClothQuality(editingQuality.oldName, editingQuality.newName);
    if (!res.ok) {
      showToast(res.error, 'danger');
      return;
    }
    setEditingQuality(null);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-main">Settings</h1>
          <p className="text-base font-medium text-text-muted mt-1">
            Manage yarn and cloth qualities, user PINs, supervisor rules, and factory backups
          </p>
        </div>
        <HelpButton
          title="Settings Page Help"
          lines={[
            '1. Add or rename Yarn, Cloth and Saree Qualities used across your factory.',
            '2. Set the Warping rate and Credit days (used for overdue collection).',
            '3. Add Supervisors or change 4-digit login PINs for Admin and Supervisors.',
            '4. Download JSON backup regularly so your browser data is always safe.',
          ]}
        />
      </div>

      {/* Qualities Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Yarn Qualities" subtitle="Used in Yarn Bill and Yarn Stock">
          <form onSubmit={handleAddYarnQuality} className="flex flex-wrap gap-3 mb-4">
            <Input
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={newYarnQuality}
              onChange={(e) => setNewYarnQuality(e.target.value)}
              placeholder="New Yarn Quality (e.g. 80s Cotton)"
            />
            <Button type="submit" icon={Plus}>
              Add
            </Button>
          </form>
          <div className="space-y-2">
            {(state.yarnQualities || []).map((q) => (
              <div
                key={q}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded border border-border bg-bg"
              >
                <span className="text-base font-bold text-text-main">{q}</span>
                <Button
                  variant="secondary"
                  icon={Edit3}
                  className="px-3 min-h-[38px]"
                  onClick={() =>
                    setEditingQuality({ type: 'yarn', oldName: q, newName: q })
                  }
                >
                  Edit
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Cloth Qualities" subtitle="Used in Karigar Work, Orders, and Cloth Stock">
          <form onSubmit={handleAddClothQuality} className="flex flex-wrap gap-3 mb-4">
            <Input
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={newClothQuality}
              onChange={(e) => setNewClothQuality(e.target.value)}
              placeholder='New Cloth Quality (e.g. Cotton 58")'
            />
            <Button type="submit" icon={Plus}>
              Add
            </Button>
          </form>
          <div className="space-y-2">
            {(state.clothQualities || []).map((q) => (
              <div
                key={q}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded border border-border bg-bg"
              >
                <span className="text-base font-bold text-text-main">{q}</span>
                <Button
                  variant="secondary"
                  icon={Edit3}
                  className="px-3 min-h-[38px]"
                  onClick={() =>
                    setEditingQuality({ type: 'cloth', oldName: q, newName: q })
                  }
                >
                  Edit
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Saree Qualities" subtitle="Used in Saree entries, Saree Stock, Orders and Challans">
          <form onSubmit={handleAddSareeQuality} className="flex flex-wrap gap-3 mb-4">
            <Input
              className="flex-1 basis-full sm:basis-auto sm:min-w-[200px]"
              value={newSareeQuality}
              onChange={(e) => setNewSareeQuality(e.target.value)}
              placeholder="New Saree Quality (e.g. Silk Jacquard)"
            />
            <Button type="submit" icon={Plus}>
              Add
            </Button>
          </form>
          <div className="space-y-2">
            {(state.sareeQualities || []).length === 0 && (
              <p className="text-base font-semibold text-text-muted">No saree qualities yet.</p>
            )}
            {(state.sareeQualities || []).map((q) => (
              <div key={q} className="flex items-center justify-between gap-3 px-4 py-3 rounded border border-border bg-bg">
                <span className="text-base font-bold text-text-main">{q}</span>
                <Button
                  variant="secondary"
                  icon={Edit3}
                  className="px-3 min-h-[38px]"
                  onClick={() => setEditingQuality({ type: 'saree', oldName: q, newName: q })}
                >
                  Edit
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Machine Types" subtitle="These types are fixed">
          <div className="space-y-2">
            {MACHINE_TYPES.map((t) => (
              <div key={t} className="px-4 py-3 rounded border border-border bg-bg text-base font-bold text-text-main">
                {t}
                {t === 'Rapier Jacquard' && <span className="text-sm font-semibold text-text-muted"> (used for sarees)</span>}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Users & PINs */}
      <Card
        title="Users and 4-Digit PINs"
        subtitle="Add Supervisors or change login PINs"
        rightAction={
          <Button
            icon={UserPlus}
            onClick={() => {
              setUserError('');
              setUserForm({ id: null, name: '', pin: '', role: 'supervisor' });
              setUserModalOpen(true);
            }}
          >
            + Add Supervisor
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
                <div className="flex items-center justify-center gap-2">
                  <Button
                    variant="secondary"
                    icon={KeyRound}
                    className="px-3 min-h-[38px]"
                    onClick={() => {
                      setUserError('');
                      setUserForm({ id: r.id, name: r.name, pin: r.pin, role: r.role });
                      setUserModalOpen(true);
                    }}
                  >
                    Edit / PIN
                  </Button>
                  {r.role !== 'admin' && (
                    <Button
                      variant="outlineDanger"
                      icon={Trash2}
                      className="px-3 min-h-[38px]"
                      onClick={() => setDeleteUserTarget(r)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
          data={state.users || []}
        />
      </Card>

      {/* Supervisor Date Limit + Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Supervisor Backdate Limit"
          subtitle="How many past days a Supervisor can enter or edit"
        >
          <form onSubmit={handleSaveBackdateDays} className="flex flex-wrap items-end gap-4">
            <Input
              label="Days a Supervisor can go back"
              type="number"
              min="0"
              max="30"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[220px]"
              value={backdateDays}
              onChange={(e) => setBackdateDays(e.target.value)}
              helper="Default is 2 days. Set 0 for today only."
            />
            <div className="pb-6">
              <Button type="submit" icon={Save}>
                Save Rule
              </Button>
            </div>
          </form>
        </Card>

        <Card
          title="Warping Rate"
          subtitle="Default rate per meter filled in a new Warping Bill"
        >
          <form onSubmit={handleSaveWarpRate} className="flex flex-wrap items-end gap-4">
            <Input
              label="Rate per Meter (₹)"
              type="number"
              step="0.01"
              min="0"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[220px]"
              value={warpRate}
              onChange={(e) => setWarpRate(e.target.value)}
              helper="Old bills keep their own saved rate"
            />
            <div className="pb-6">
              <Button type="submit" icon={Save}>
                Save Rate
              </Button>
            </div>
          </form>
        </Card>

        <Card title="Credit Days" subtitle="Maal bills become overdue after these many days">
          <form onSubmit={handleSaveCreditDays} className="flex flex-wrap items-end gap-4">
            <Input
              label="Days to pay"
              type="number"
              min="0"
              max="365"
              className="flex-1 basis-full sm:basis-auto sm:min-w-[220px]"
              value={creditDays}
              onChange={(e) => setCreditDays(e.target.value)}
              helper="Due date = challan / bill date + these days. Yarn bills use their own Due Date if given."
            />
            <div className="pb-6">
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

      {/* Rename Quality Modal */}
      <Modal
        isOpen={Boolean(editingQuality)}
        onClose={() => setEditingQuality(null)}
        title="Rename Quality"
        subtitle="All past entries with this quality will also update automatically"
        maxWidth="max-w-md"
      >
        {editingQuality && (
          <form onSubmit={handleSaveRenameQuality} className="space-y-4">
            <Input
              label="Quality Name"
              required
              value={editingQuality.newName}
              onChange={(e) =>
                setEditingQuality({ ...editingQuality, newName: e.target.value })
              }
            />
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                icon={X}
                onClick={() => setEditingQuality(null)}
              >
                Cancel
              </Button>
              <Button type="submit" icon={Check}>
                Save Name
              </Button>
            </div>
          </form>
        )}
      </Modal>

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
