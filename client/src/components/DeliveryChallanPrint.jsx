import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { DC_ROWS_PER_GROUP, buildDcPages, formatDcDate, formatDcMeter } from '../utils/deliveryChallan';

// Print-only Delivery Challan, laid out like the factory's printed challan:
// company header, [DELIVERY CHALLAN], party (left) + challan info (right),
// Quality / Total Pcs / Meters, 5 side-by-side SrNo-Meter groups, totals, signatures.
// Render while `challan` is set (page content gets `no-print`); onDone fires after printing.
const STYLES = `
@page { size: A4 portrait; margin: 10mm; }
@media print { html, body { margin: 0 !important; padding: 0 !important; height: auto !important; min-height: 0 !important; background: #fff !important; } #root { display: none !important; } }
.dc-print { font-family: 'Courier New', Courier, monospace; color: #000; font-size: 10.5pt; line-height: 1.35; }
.dc-page { page-break-after: always; break-after: page; padding: 2mm 1mm; }
.dc-page:last-child { page-break-after: auto; break-after: auto; }
.dc-center { text-align: center; }
.dc-tagline { font-size: 10pt; font-weight: 700; }
.dc-company { font-size: 15pt; font-weight: 800; letter-spacing: 0.5px; margin: 1mm 0; }
.dc-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 4mm; }
.dc-b { font-weight: 700; }
.dc-dash { border-top: 1.2px dashed #000; margin: 1.5mm 0; }
.dc-title { display: flex; align-items: center; gap: 2mm; margin: 2mm 0 1mm; }
.dc-title::before, .dc-title::after { content: ''; flex: 1; border-top: 1.2px dashed #000; }
.dc-title span { font-weight: 800; white-space: nowrap; }
.dc-party { flex: 1; min-width: 0; }
.dc-party-lines { padding-left: 11ch; text-transform: uppercase; }
.dc-info { width: 46%; }
.dc-info td { padding: 0 1mm 0 0; vertical-align: top; }
.dc-info td:first-child { width: 12ch; white-space: nowrap; }
.dc-grid { width: 100%; border-collapse: collapse; table-layout: fixed; }
.dc-grid th, .dc-grid td { padding: 0.4mm 1mm; text-align: right; white-space: nowrap; }
.dc-grid th { font-weight: 700; }
.dc-grid .dc-sr { width: 8%; }
.dc-grid .dc-m { width: 12%; }
.dc-grid tfoot td { font-weight: 700; padding-top: 1mm; }
.dc-sign { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 4mm; }
.dc-sign-right { text-align: right; }
.dc-sign-space { height: 14mm; }
.dc-page-no { font-size: 8.5pt; text-align: right; }
.dc-saree { width: 100%; border-collapse: collapse; table-layout: fixed; }
.dc-saree th, .dc-saree td { padding: 0.6mm 2mm; }
.dc-saree th { font-weight: 700; }
.dc-tr { text-align: right; }
.dc-tl { text-align: left; }
.dc-up { text-transform: uppercase; }
`;

export default function DeliveryChallanPrint({ challan, factory, onDone }) {
  useEffect(() => {
    if (!challan) return undefined;
    const done = () => onDone?.();
    window.addEventListener('afterprint', done);
    const timer = setTimeout(() => window.print(), 150);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', done);
    };
  }, [challan, onDone]);

  if (!challan) return null;
  const isSaree = challan.itemType === 'saree';
  // Cloth: 60 meters per page in 5 groups. Saree: one item table (long lists flow onto the next page).
  const pages = isSaree ? [{ groups: [] }] : buildDcPages(challan.pieces);
  const f = factory || {};
  const addressLines = String(challan.partyAddress || '').split(/\r?\n/).filter(Boolean);

  const sheet = (
    <div className="print-only dc-print">
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      {pages.map((page, pageIndex) => (
        <div className="dc-page" key={pageIndex}>
          {f.tagline && <div className="dc-center dc-tagline">{f.tagline}</div>}
          <div className="dc-center dc-company">{String(f.name || '').toUpperCase()}</div>
          {f.address && <div className="dc-center">{f.address}</div>}
          <div className="dc-row">
            <div className="dc-b">{f.gst ? `GST NO.: ${f.gst}` : ''}</div>
            <div className="dc-b">{f.pan ? `PAN No.: ${f.pan}` : ''}</div>
          </div>

          <div className="dc-title">
            <span>[DELIVERY CHALLAN]</span>
          </div>

          <div className="dc-row">
            <div className="dc-party">
              <div>
                M/s.&nbsp;&nbsp;&nbsp;<span className="dc-b">{String(challan.partyName || '').toUpperCase()}</span>
              </div>
              <div className="dc-party-lines">
                {addressLines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
                {challan.partyGst && <div>GST No.- {challan.partyGst}</div>}
              </div>
            </div>
            <table className="dc-info">
              <tbody>
                <tr>
                  <td>Challan No.</td>
                  <td>: <span className="dc-b">{challan.challanNo}</span></td>
                </tr>
                <tr>
                  <td>Date</td>
                  <td>: <span className="dc-b">{formatDcDate(challan.date)}</span></td>
                </tr>
                <tr>
                  <td>HSN Code</td>
                  <td>: {challan.hsnCode || '-'}</td>
                </tr>
                <tr>
                  <td className="dc-b">Broker</td>
                  <td>: <span className="dc-b">{String(challan.brokerName || '-').toUpperCase()}</span></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="dc-dash" />
          {isSaree ? (
            <div className="dc-row">
              <div>
                Item :&nbsp;&nbsp;<span className="dc-b">SAREE</span>
              </div>
              <div>
                Total Pcs :&nbsp;&nbsp;<span className="dc-b">{challan.totalPieces}</span>
              </div>
            </div>
          ) : (
            <div className="dc-row">
              <div>
                Quality :&nbsp;&nbsp;<span className="dc-b">{String(challan.quality || '').toUpperCase()}</span>
              </div>
              <div>
                Total Pcs :&nbsp;&nbsp;<span className="dc-b">{challan.totalPieces}</span>
                &nbsp;&nbsp;&nbsp;&nbsp;Meters :&nbsp;&nbsp;<span className="dc-b">{formatDcMeter(challan.totalMeters)}</span>
              </div>
            </div>
          )}
          <div className="dc-dash" />

          {isSaree ? (
            <table className="dc-saree">
              <colgroup>
                <col style={{ width: '10%' }} />
                <col style={{ width: '25%' }} />
                <col style={{ width: '45%' }} />
                <col style={{ width: '20%' }} />
              </colgroup>
              <thead>
                <tr>
                  <th className="dc-tr">SrNo</th>
                  <th className="dc-tl">Design No</th>
                  <th className="dc-tl">Quality</th>
                  <th className="dc-tr">Pcs</th>
                </tr>
                <tr>
                  <td colSpan={4} style={{ padding: 0 }}>
                    <div className="dc-dash" />
                  </td>
                </tr>
              </thead>
              <tbody>
                {(challan.sareeItems || []).map((it, i) => (
                  <tr key={i}>
                    <td className="dc-tr">{i + 1}</td>
                    <td className="dc-tl dc-up">{it.designNo}</td>
                    <td className="dc-tl dc-up">{it.quality}</td>
                    <td className="dc-tr">{it.qty}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} style={{ padding: 0 }}>
                    <div className="dc-dash" />
                  </td>
                </tr>
                <tr>
                  <td className="dc-tl dc-b" colSpan={3}>Total</td>
                  <td className="dc-tr dc-b">{challan.totalPieces}</td>
                </tr>
                <tr>
                  <td colSpan={4} style={{ padding: 0 }}>
                    <div className="dc-dash" />
                  </td>
                </tr>
              </tfoot>
            </table>
          ) : (
          <table className="dc-grid">
            <colgroup>
              {page.groups.map((_, g) => (
                <React.Fragment key={g}>
                  <col className="dc-sr" />
                  <col className="dc-m" />
                </React.Fragment>
              ))}
            </colgroup>
            <thead>
              <tr>
                {page.groups.map((_, g) => (
                  <React.Fragment key={g}>
                    <th>SrNo</th>
                    <th>Meter</th>
                  </React.Fragment>
                ))}
              </tr>
              <tr>
                <td colSpan={page.groups.length * 2} style={{ padding: 0 }}>
                  <div className="dc-dash" />
                </td>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: DC_ROWS_PER_GROUP }).map((_, r) => (
                <tr key={r}>
                  {page.groups.map((group, g) => {
                    const p = group.rows[r];
                    return (
                      <React.Fragment key={g}>
                        <td>{p ? p.srNo : ' '}</td>
                        <td>{p ? formatDcMeter(p.meter) : ''}</td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={page.groups.length * 2} style={{ padding: 0 }}>
                  <div className="dc-dash" />
                </td>
              </tr>
              <tr>
                {page.groups.map((group, g) => (
                  <React.Fragment key={g}>
                    <td style={{ textAlign: 'left' }}>{g === 0 ? 'Total' : ''}</td>
                    <td>{group.rows.length ? formatDcMeter(group.total) : ''}</td>
                  </React.Fragment>
                ))}
              </tr>
              <tr>
                <td colSpan={page.groups.length * 2} style={{ padding: 0 }}>
                  <div className="dc-dash" />
                </td>
              </tr>
            </tfoot>
          </table>
          )}

          <div className="dc-sign">
            <div>Received with Goods condition ____________</div>
            <div className="dc-sign-right">
              <div className="dc-b">For {String(f.name || '').toUpperCase()}</div>
              <div className="dc-sign-space" />
              <div>Authorised Signatory</div>
            </div>
          </div>
          {pages.length > 1 && (
            <div className="dc-page-no">
              Page {pageIndex + 1} of {pages.length}
            </div>
          )}
        </div>
      ))}
    </div>
  );
  // Rendered straight into <body> (outside the app) so it always starts at the top of the page
  return typeof document === 'undefined' ? sheet : createPortal(sheet, document.body);
}
