import React, { useEffect } from 'react';
import PrintHeader from './PrintHeader';

// Prints one bill. Render it while `sheet` is set; the page content should get the
// `no-print` class meanwhile. Calls onDone after the print dialog closes.
export default function PrintSheet({ sheet, onDone }) {
  useEffect(() => {
    if (!sheet) return undefined;
    const done = () => onDone?.();
    window.addEventListener('afterprint', done);
    const timer = setTimeout(() => window.print(), 150);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', done);
    };
  }, [sheet, onDone]);

  if (!sheet) return null;
  return (
    <div className="print-only">
      <PrintHeader title={sheet.title} subtitle={sheet.subtitle} />
      <table className="w-full border-collapse text-base mb-5">
        <tbody>
          {sheet.details.map(([k, v]) => {
            const isGrandTotal = k === 'Final Grand Total';
            return (
              <tr key={k} className={`border border-border ${isGrandTotal ? 'bg-primary-light' : ''}`}>
                <td className={`px-3 py-2 font-bold w-1/3 ${isGrandTotal ? 'bg-primary-light text-primary text-lg' : 'bg-table-header'}`}>
                  {k}
                </td>
                <td className={`px-3 py-2 ${isGrandTotal ? 'font-extrabold text-primary text-lg' : 'font-semibold'}`}>
                  {v}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {sheet.itemHead && sheet.itemRows?.length > 0 && (
        <table className="w-full border-collapse text-base">
          <thead>
            <tr className="bg-table-header">
              {sheet.itemHead.map((h) => (
                <th key={h} className="border border-border px-3 py-2 text-left font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.itemRows.map((row, i) => (
              <tr key={i}>
                {row.map((c, j) => (
                  <td key={j} className="border border-border px-3 py-2">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
