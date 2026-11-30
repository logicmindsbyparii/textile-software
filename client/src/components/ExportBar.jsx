import React from 'react';
import { FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import Button from './Button';
import { exportTableToExcel } from '../utils/exportExcel';
import { exportTableToPdf } from '../utils/exportPdf';

// PDF / Excel / Print buttons for one table
export default function ExportBar({ title, subtitle, columns, rows, filename, summaryLines = [], print = true }) {
  const empty = !rows || rows.length === 0;
  return (
    <div className="no-print flex flex-wrap gap-2">
      <Button
        variant="soft"
        icon={FileDown}
        disabled={empty}
        onClick={() => exportTableToPdf({ title, subtitle, columns, rows, summaryLines, filename: `${filename}.pdf` })}
      >
        PDF
      </Button>
      <Button
        variant="success"
        icon={FileSpreadsheet}
        disabled={empty}
        onClick={() => exportTableToExcel({ sheetName: title, columns, rows, filename: `${filename}.xlsx` })}
      >
        Excel
      </Button>
      {print && (
        <Button variant="secondary" icon={Printer} disabled={empty} onClick={() => window.print()}>
          Print
        </Button>
      )}
    </div>
  );
}
