import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { formatDcDate, formatDcMeter } from '../utils/deliveryChallan';
import { amountInWords, formatInvoiceMoney, invoiceRows } from '../utils/taxInvoice';
import { round2 } from '../utils/formatters';

// Print-only Tax Invoice for a Challan Bill made from a Delivery Challan.
// `bill` comes from selectChallans (totals already worked out), `dc` is the linked Delivery Challan.
const STYLES = `
@page { size: A4 portrait; margin: 8mm; }
@media print { html, body { margin: 0 !important; padding: 0 !important; height: auto !important; min-height: 0 !important; background: #fff !important; } #root { display: none !important; } }
.ti-print { font-family: Courier New, Courier, monospace; color: #000; font-size: 10.5pt; line-height: 1.3; }
.ti-sheet { border: 1.2px solid #000; padding: 4mm 5mm; height: 275mm; overflow: hidden; break-inside: avoid; page-break-inside: avoid; display: flex; flex-direction: column; box-sizing: border-box; }
.ti-center { text-align: center; }
.ti-b { font-weight: 700; }
.ti-tag { font-size: 11pt; font-weight: 700; letter-spacing: 0.5px; }
.ti-head { position: relative; }
.ti-orig { position: absolute; right: 0; top: 6mm; font-weight: 800; font-size: 11pt; }
.ti-title { font-size: 15pt; font-weight: 800; letter-spacing: 2px; }
.ti-company { font-size: 24pt; font-weight: 900; letter-spacing: 1px; line-height: 1.15; }
.ti-dash { border-top: 1.2px dashed #000; margin: 1.8mm 0; }
.ti-row { display: flex; justify-content: space-between; gap: 4mm; }
.ti-split { display: flex; }
.ti-left { flex: 1; padding-right: 3mm; border-right: 1.2px solid #000; min-width: 0; }
.ti-right { width: 50%; padding-left: 3mm; display: flex; flex-direction: column; }
.ti-kv { border-collapse: collapse; }
.ti-kv td { padding: 0 1mm 0 0; vertical-align: top; white-space: nowrap; }
.ti-up { text-transform: uppercase; }
.ti-items { width: 100%; border-collapse: collapse; table-layout: fixed; }
.ti-items th, .ti-items td { padding: 0.6mm 1mm; white-space: nowrap; }
.ti-items th { font-weight: 700; }
.ti-r { text-align: right; }
.ti-l { text-align: left; }
.ti-grow { flex: 1; min-height: 20mm; }
.ti-sum { width: 62%; margin-left: auto; border-collapse: collapse; }
.ti-sum td { padding: 0.4mm 1mm; white-space: nowrap; }
.ti-terms { font-size: 8.5pt; white-space: pre-line; }
.ti-sign { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 12mm; }
`;

const money2 = (v) => round2(v).toFixed(2);

export default function TaxInvoicePrint({ bill, dc, factory, onDone }) {
  useEffect(() => {
    if (!bill) return undefined;
    const done = () => onDone?.();
    window.addEventListener('afterprint', done);
    const timer = setTimeout(() => window.print(), 150);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', done);
    };
  }, [bill, onDone]);

  if (!bill) return null;
  const f = factory || {};
  const d = dc || {};
  const rows = invoiceRows(bill, d);
  const pcs = rows.reduce((s, r) => s + Number(r.pcs || 0), 0);
  const qty = round2(rows.reduce((s, r) => s + Number(r.qty || 0), 0));
  const allPcs = rows.length > 0 && rows.every((r) => r.unit === 'Pcs');
  const addressLines = String(d.partyAddress || '').split(/\r?\n/).filter(Boolean);
  const half = round2((bill.gstRate || 0) / 2);
  const roundOff = Number(bill.roundOff || 0);

  const sheet = (
    <div className="print-only ti-print">
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      <div className="ti-sheet">
        <div className="ti-head ti-center">
          {f.tagline && <div className="ti-tag">{f.tagline}</div>}
          <div className="ti-title">TAX INVOICE</div>
          <div className="ti-orig">ORIGINAL</div>
          <div className="ti-company">{String(f.name || '').toUpperCase()}</div>
          {f.address && <div style={{ whiteSpace: 'pre-line' }}>{f.address}</div>}
        </div>

        <div className="ti-dash" />
        <div className="ti-row">
          <div>
            {f.gst && (
              <div className="ti-b">
                GST No. : {f.gst}
              </div>
            )}
            {f.pan && <div>PAN No. : {f.pan}</div>}
          </div>
          {f.phone && <div>Phones : {f.phone}</div>}
        </div>
        <div className="ti-dash" />

        <div className="ti-split">
          <div className="ti-left">
            <div>Details of Receiver (Billed to)</div>
            <div className="ti-b ti-up">{d.partyName || bill.partyName}</div>
            {addressLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
            {(d.partyState || d.partyStateCode) && (
              <div>
                State : {d.partyState || '-'}&nbsp;&nbsp;&nbsp;Code : {d.partyStateCode || '-'}
              </div>
            )}
            {(d.partyGst || bill.party?.gst) && <div>GST No. : {d.partyGst || bill.party?.gst}</div>}
            {d.partyPan && <div>PAN&nbsp;&nbsp;&nbsp;&nbsp;: {d.partyPan}</div>}
          </div>
          <div className="ti-right">
            <table className="ti-kv">
              <tbody>
                <tr>
                  <td>Invoice No.</td>
                  <td>: {bill.challanNo}</td>
                  <td style={{ paddingLeft: '3mm' }}>Date : {formatDcDate(bill.date)}</td>
                </tr>
                <tr>
                  <td>Challan No.</td>
                  <td>: {d.challanNo || '-'}</td>
                  <td style={{ paddingLeft: '3mm' }}>Date : {formatDcDate(d.date)}</td>
                </tr>
                <tr>
                  <td>Order No.</td>
                  <td colSpan={2}>: {d.orderNo || '-'}</td>
                </tr>
                <tr>
                  <td>Order Date</td>
                  <td colSpan={2}>: {d.orderDate ? formatDcDate(d.orderDate) : '-'}</td>
                </tr>
              </tbody>
            </table>
            <div style={{ flex: 1 }} />
            <div>
              Broker&nbsp;&nbsp;&nbsp;&nbsp;:&nbsp;<span className="ti-b ti-up">{d.brokerName || bill.brokerName || '-'}</span>
            </div>
          </div>
        </div>

        <div className="ti-dash" />
        <div className="ti-row">
          <span>L.R.No. : {d.lrNo || bill.lrNo || '-'}</span>
          <span>L.R.Dt. : {d.lrDate ? formatDcDate(d.lrDate) : '-'}</span>
          <span>Vehicle No. : {d.vehicleNo || bill.vehicleNo || '-'}</span>
        </div>
        <div className="ti-row">
          <span>Destination : {d.destination || '-'}</span>
          <span>Transport : {d.transportName || bill.transportName || '-'}</span>
        </div>
        <div className="ti-dash" />

        <table className="ti-items">
          <colgroup>
            <col style={{ width: '30%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '14%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '19%' }} />
          </colgroup>
          <thead>
            <tr>
              <th className="ti-l">Description</th>
              <th className="ti-r">HSN Code</th>
              <th className="ti-r">Pcs</th>
              <th className="ti-r">Quantity</th>
              <th className="ti-l" style={{ paddingLeft: '3mm' }}>Unit</th>
              <th className="ti-r">Rate</th>
              <th className="ti-r">Rs.</th>
            </tr>
            <tr>
              <td colSpan={7} style={{ padding: 0 }}>
                <div className="ti-dash" />
              </td>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <td className="ti-l ti-up" style={{ whiteSpace: 'normal' }}>{row.desc}</td>
                <td className="ti-r">{d.hsnCode || '-'}</td>
                <td className="ti-r">{row.pcs || '-'}</td>
                <td className="ti-r">{row.unit === 'Pcs' ? row.qty : formatDcMeter(row.qty)}</td>
                <td className="ti-l" style={{ paddingLeft: '3mm' }}>{row.unit}</td>
                <td className="ti-r">{money2(row.rate)}</td>
                <td className="ti-r ti-b">{formatInvoiceMoney(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ti-grow" />

        <table className="ti-sum">
          <tbody>
            <tr>
              <td />
              <td />
              <td className="ti-r" style={{ padding: 0 }}>
                <div className="ti-dash" style={{ width: '30mm', marginLeft: 'auto' }} />
              </td>
            </tr>
            <tr>
              <td className="ti-r" colSpan={2}>Total Rs.</td>
              <td className="ti-r ti-b">{formatInvoiceMoney(bill.basicAmount)}</td>
            </tr>
            {bill.gstType === 'cgst_sgst' && (
              <>
                <tr>
                  <td>+ CGST</td>
                  <td className="ti-r">{half.toFixed(2)}%</td>
                  <td className="ti-r">{money2(bill.cgstAmount)}</td>
                </tr>
                <tr>
                  <td>+ SGST</td>
                  <td className="ti-r">{half.toFixed(2)}%</td>
                  <td className="ti-r">{money2(bill.sgstAmount)}</td>
                </tr>
              </>
            )}
            {bill.gstType === 'igst' && (
              <tr>
                <td>+ IGST</td>
                <td className="ti-r">{round2(bill.gstRate).toFixed(2)}%</td>
                <td className="ti-r">{money2(bill.igstAmount)}</td>
              </tr>
            )}
            <tr>
              <td colSpan={2} className="ti-r">Rounded Off</td>
              <td className="ti-r ti-b">{money2(roundOff)}</td>
            </tr>
          </tbody>
        </table>

        <div className="ti-dash" />
        <table className="ti-items">
          <colgroup>
            <col style={{ width: '30%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '14%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '19%' }} />
          </colgroup>
          <tbody>
            <tr>
              <td className="ti-r" colSpan={2}>Total</td>
              <td className="ti-r">{pcs || ''}</td>
              <td className="ti-r">{allPcs ? qty : formatDcMeter(qty)}</td>
              <td />
              <td className="ti-r">Rs.</td>
              <td className="ti-r ti-b">{formatInvoiceMoney(bill.grandTotal)}</td>
            </tr>
          </tbody>
        </table>
        <div>Rupees : {amountInWords(bill.grandTotal)}</div>
        <div className="ti-dash" />

        {f.terms && (
          <>
            <div>TERMS :</div>
            <div className="ti-terms">{f.terms}</div>
            <div className="ti-dash" />
          </>
        )}

        <div className="ti-row">
          <span>E. &amp; O. E.</span>
          <span className="ti-b" style={{ fontSize: '12pt' }}>
            For {String(f.name || '').toUpperCase()}
          </span>
        </div>
        <div className="ti-sign">
          <span>Received</span>
          <span>Prepared by</span>
          <span>Authorised Signatory</span>
        </div>
      </div>
    </div>
  );
  // Rendered straight into <body> (outside the app) so it always starts at the top of the page
  return typeof document === 'undefined' ? sheet : createPortal(sheet, document.body);
}
