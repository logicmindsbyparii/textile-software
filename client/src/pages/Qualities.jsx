import React, { useState } from 'react';
import { Check, Edit3, Plus, X } from 'lucide-react';
import { useStore } from '../store';
import Button from '../components/Button';
import Card from '../components/Card';
import HelpButton from '../components/HelpButton';
import Input from '../components/Input';
import Modal from '../components/Modal';

const QUALITY_GROUPS = [
  {
    type: 'yarn',
    title: 'Yarn Qualities',
    subtitle: 'Used in Yarn Bill, Yarn Stock, and Warping',
    stateKey: 'yarnQualities',
    placeholder: 'New Yarn Quality (e.g. 80s Cotton)',
    emptyMessage: 'No yarn qualities yet.',
    addAction: 'addYarnQuality',
    renameAction: 'renameYarnQuality',
  },
  {
    type: 'cloth',
    title: 'Cloth Qualities',
    subtitle: 'Used in Karigar Work, Orders, and Cloth Stock',
    stateKey: 'clothQualities',
    placeholder: 'New Cloth Quality (e.g. Cotton 58")',
    emptyMessage: 'No cloth qualities yet.',
    addAction: 'addClothQuality',
    renameAction: 'renameClothQuality',
  },
  {
    type: 'saree',
    title: 'Saree Qualities',
    subtitle: 'Used in Saree entries, Saree Stock, Orders and Challans',
    stateKey: 'sareeQualities',
    placeholder: 'New Saree Quality (e.g. Silk Jacquard)',
    emptyMessage: 'No saree qualities yet.',
    addAction: 'addSareeQuality',
    renameAction: 'renameSareeQuality',
  },
];

const GROUP_BY_TYPE = Object.fromEntries(QUALITY_GROUPS.map((g) => [g.type, g]));

export default function Qualities() {
  const { state, isAdmin, actions, showToast } = useStore();
  const [drafts, setDrafts] = useState({ yarn: '', cloth: '', saree: '' });
  const [editingQuality, setEditingQuality] = useState(null); // { type, oldName, newName }

  const handleAdd = (group) => {
    const res = actions[group.addAction](drafts[group.type]);
    if (!res.ok) {
      showToast(res.error, 'danger');
      return;
    }
    setDrafts((prev) => ({ ...prev, [group.type]: '' }));
  };

  const handleSaveRename = (e) => {
    e.preventDefault();
    if (!editingQuality) return;
    const group = GROUP_BY_TYPE[editingQuality.type];
    if (!group) return;
    const res = actions[group.renameAction](editingQuality.oldName, editingQuality.newName);
    if (!res.ok) {
      showToast(res.error, 'danger');
      return;
    }
    setEditingQuality(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-text-main">Qualities</h1>
          <p className="text-sm font-medium text-text-muted mt-0.5">
            Add or rename Yarn, Cloth, and Saree qualities used across your factory
          </p>
        </div>
        <HelpButton
          title="Qualities Page Help"
          lines={[
            '1. Add Yarn, Cloth, and Saree qualities here so they appear in bills, entries, orders, and stock.',
            '2. Tap "Edit" next to any quality to rename it.',
            '3. Renaming a quality updates all past entries with that quality automatically.',
          ]}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {QUALITY_GROUPS.map((group) => {
          const list = state[group.stateKey] || [];
          return (
            <Card key={group.type} title={group.title} subtitle={group.subtitle}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAdd(group);
                }}
                className="flex flex-wrap gap-2 mb-3"
              >
                <Input
                  className="flex-1 basis-full sm:basis-auto sm:min-w-[180px]"
                  value={drafts[group.type]}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [group.type]: e.target.value }))}
                  placeholder={group.placeholder}
                />
                <Button type="submit" icon={Plus}>
                  Add
                </Button>
              </form>
              <div className="space-y-1.5">
                {list.length === 0 && (
                  <p className="text-sm font-semibold text-text-muted">{group.emptyMessage}</p>
                )}
                {list.map((q) => (
                  <div
                    key={q}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded border border-border bg-bg"
                  >
                    <span className="text-sm font-bold text-text-main">{q}</span>
                    {isAdmin && (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Edit3}
                        onClick={() => setEditingQuality({ type: group.type, oldName: q, newName: q })}
                      >
                        Edit
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        isOpen={Boolean(editingQuality)}
        onClose={() => setEditingQuality(null)}
        title="Rename Quality"
        subtitle="All past entries with this quality will also update automatically"
        maxWidth="max-w-md"
      >
        {editingQuality && (
          <form onSubmit={handleSaveRename} className="space-y-4">
            <Input
              label="Quality Name"
              required
              value={editingQuality.newName}
              onChange={(e) => setEditingQuality({ ...editingQuality, newName: e.target.value })}
            />
            <div className="flex justify-end gap-3">
              <Button variant="secondary" icon={X} onClick={() => setEditingQuality(null)}>
                Cancel
              </Button>
              <Button type="submit" icon={Check}>
                Save Name
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
