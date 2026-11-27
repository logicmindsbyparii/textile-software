import React, { useMemo, useState } from 'react';
import { useStore } from '../../store';
import { formatDateDisplay } from '../../utils/dateUtils';
import { formatRupees, formatRupeesPdf } from '../../utils/formatters';
import Card from '../../components/Card';
import ExportBar from '../../components/ExportBar';
import PrintHeader from '../../components/PrintHeader';
import Select from '../../components/Select';
import StatTile from '../../components/StatTile';
import Table from '../../components/Table';

const balLabel = (v, pdf) => {
  const f = pdf ? formatRupeesPdf : formatRupees;
  if (Math.abs(v) < 0.005) return f(0);
  return v > 0 ? `${f(v)} Dr` : `${f(-v)} Cr`;
};

export default function LedgerTab() {
  const { state, selectors } = useStore();
  const [partyId, setPartyId] = useState(state.parties?.[0]?.id || '');
  const party = (state.parties || []).find((p) => p.id === partyId);
  const ledger = useMemo(() => selectors.selectPartyLedger(state, partyId), [state, partyId, selectors]);

  const columns = [
    { key: 'date', label: 'Date', render: (r) => formatDateDisplay(r.date), pdfValue: (r) => formatDateDisplay(r.date), excelValue: (r) => formatDateDisplay(r.date) },
    { key: 'details', label: 'Details' },
    { key: 'debit', label: 'Debit', align: 'right', render: (r) => (r.debit ? formatRupees(r.debit) : '-'), pdfValue: (r) => (r.debit ? formatRupeesPdf(r.debit) : ''), excelValue: (r) => r.debit || '' },
    { key: 'credit', label: 'Credit', align: 'right', render: (r) => (r.credit ? formatRupees(r.credit) : '-'), pdfValue: (r) => (r.credit ? formatRupeesPdf(r.credit) : ''), excelValue: (r) => r.credit || '' },
    { key: 'balance', label: 'Balance', align: 'right', render: (r) => <span className="font-extrabold">{balLabel(r.balance)}</span>, pdfValue: (r) => balLabel(r.balance, true), excelValue: (r) => r.balance },
  ];
  const title = `Party Ledger - ${party?.name || ''}`;

  return (
    <div className="space-y-6">
      <div className="no-print bg-surface p-3 rounded-card border border-border shadow-soft">
        <Select
          label="Choose Party"
          value={partyId}
          onChange={(e) => setPartyId(e.target.value)}
          placeholder="Select party..."
          options={(state.parties || []).map((p) => ({ value: p.id, label: p.name }))}
          helper="Dr = party has to pay us. Cr = we have to pay the party."
        />
      </div>

      {party && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatTile label="Total Debit" value={formatRupees(ledger.totalDebit)} />
          <StatTile label="Total Credit" value={formatRupees(ledger.totalCredit)} />
          <StatTile label="Closing Balance" value={balLabel(ledger.closing)} tone={ledger.closing > 0 ? 'primary' : ledger.closing < 0 ? 'danger' : 'default'} />
        </div>
      )}

      <div className="print-container">
        <PrintHeader title={title} subtitle={party ? `Mobile: ${party.mobile || '-'}  |  GST: ${party.gst || '-'}` : ''} />
        <Card
          title={title}
          rightAction={
            <ExportBar
              title={title}
              subtitle={party?.city || ''}
              columns={columns}
              rows={ledger.rows}
              filename={`ledger-${(party?.name || 'party').replace(/\s+/g, '-')}`}
              summaryLines={[`Total Debit: ${formatRupeesPdf(ledger.totalDebit)}   Total Credit: ${formatRupeesPdf(ledger.totalCredit)}   Closing: ${balLabel(ledger.closing, true)}`]}
            />
          }
        >
          <Table columns={columns} data={ledger.rows} emptyMessage="No entries for this party yet." />
        </Card>
      </div>
    </div>
  );
}
