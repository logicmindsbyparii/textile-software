import * as XLSX from 'xlsx';

export const exportTableToExcel = ({
  sheetName = 'Report',
  columns = [],
  rows = [],
  filename = 'tanabana-report.xlsx',
}) => {
  const formattedRows = rows.map((row) => {
    const obj = {};
    columns.forEach((col) => {
      const value = typeof col.excelValue === 'function' ? col.excelValue(row) : row[col.key];
      obj[col.label] = value !== undefined && value !== null ? value : '';
    });
    return obj;
  });

  const worksheet = XLSX.utils.json_to_sheet(formattedRows);
  worksheet['!cols'] = columns.map((col) => ({
    wch: Math.max(String(col.label).length + 6, 16),
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename);
};
