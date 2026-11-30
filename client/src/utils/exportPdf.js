import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateDisplay } from './dateUtils';
import { formatQty, formatRupeesPdf } from './formatters';

const sanitizePdfText = (val) => {
  if (val === undefined || val === null) return '';
  return String(val).replace(/₹/g, 'Rs. ');
};

const drawBrandHeader = (doc, title, subtitle) => {
  doc.setFillColor(15, 92, 110); // #0F5C6E
  doc.rect(0, 0, 595.28, 72, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('TanaBana - Loom Factory Manager', 36, 34);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Factory Operations & Accounts Statement', 36, 54);

  doc.setTextColor(27, 36, 48); // #1B2430
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(sanitizePdfText(title), 36, 102);

  doc.setTextColor(91, 102, 116); // #5B6674
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const genText = `Generated: ${new Date().toLocaleString('en-IN')}`;
  doc.text(sanitizePdfText(subtitle ? `${subtitle}  |  ${genText}` : genText), 36, 120);
};

export const exportTableToPdf = ({
  title,
  subtitle = '',
  columns = [],
  rows = [],
  summaryLines = [],
  filename = 'tanabana-report.pdf',
}) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  drawBrandHeader(doc, title, subtitle);

  const head = [columns.map((c) => sanitizePdfText(c.label))];
  const body = rows.map((row) =>
    columns.map((c) => {
      const val = typeof c.pdfValue === 'function' ? c.pdfValue(row) : row[c.key];
      return sanitizePdfText(val);
    })
  );

  autoTable(doc, {
    startY: 136,
    head,
    body,
    theme: 'grid',
    styles: {
      fontSize: 10,
      cellPadding: 7,
      textColor: [27, 36, 48],
      lineColor: [226, 229, 234],
      lineWidth: 0.75,
    },
    headStyles: {
      fillColor: [238, 241, 244], // #EEF1F4
      textColor: [27, 36, 48],
      fontStyle: 'bold',
    },
    margin: { left: 36, right: 36 },
  });

  if (summaryLines.length > 0) {
    let y = (doc.lastAutoTable?.finalY || 160) + 22;
    if (y > 760) {
      doc.addPage();
      y = 50;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(27, 36, 48);
    summaryLines.forEach((line, idx) => {
      doc.text(sanitizePdfText(line), 36, y + idx * 18);
    });
  }

  doc.save(filename);
};

export const exportOrderSlipPdf = ({ order, party }) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  drawBrandHeader(doc, 'Order Slip', `Order Ref: ${order.id}`);

  const isSaree = order.itemType === 'saree';
  const unit = isSaree ? 'pcs' : 'm';
  const totalAmount = Number(order.requiredMeter || 0) * Number(order.rate || 0);
  const advance = Number(order.advance || 0);
  const balance = totalAmount - advance;

  const details = [
    ['Party Name', party?.name || '-'],
    ['Mobile', party?.mobile || '-'],
    ['City', party?.city || '-'],
    ['GST Number', party?.gst || 'Not Provided'],
    ['Order Date', formatDateDisplay(order.orderDate)],
    ['Deliver By', formatDateDisplay(order.deliveryDate)],
    ['Item', isSaree ? `Saree ${order.designNo || ''} - ${order.quality}` : `Cloth - ${order.quality}`],
    [isSaree ? 'Required Pieces' : 'Required Meter', `${formatQty(order.requiredMeter)} ${unit}`],
    [isSaree ? 'Delivered Pieces' : 'Delivered Meter', `${formatQty(order.deliveredMeter || 0)} ${unit}`],
    [isSaree ? 'Rate per Piece' : 'Rate per Meter', formatRupeesPdf(order.rate)],
    ['Total Amount', formatRupeesPdf(totalAmount)],
    ['Advance Received', formatRupeesPdf(advance)],
    ['Balance Amount', formatRupeesPdf(balance)],
    ['Current Status', order.status],
    ['Remarks', order.remarks || '-'],
  ];

  autoTable(doc, {
    startY: 140,
    head: [['Field', 'Details']],
    body: details.map(([k, v]) => [k, sanitizePdfText(v)]),
    theme: 'grid',
    styles: {
      fontSize: 11,
      cellPadding: 8,
      textColor: [27, 36, 48],
      lineColor: [226, 229, 234],
      lineWidth: 0.75,
    },
    headStyles: {
      fillColor: [238, 241, 244],
      textColor: [27, 36, 48],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 160 },
    },
    margin: { left: 36, right: 36 },
  });

  doc.save(`Order-${order.id}.pdf`);
};

export const exportKarigarHisabPdf = ({ karigar, monthLabel, entries, totals, transactions }) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  drawBrandHeader(
    doc,
    `Karigar Hisab - ${karigar.name}`,
    `Month: ${monthLabel}  |  Mobile: ${karigar.mobile || '-'}`
  );

  autoTable(doc, {
    startY: 136,
    head: [['Date', 'Work', 'Qty', 'Rate', 'Earning']],
    body: entries.map((e) => [
      formatDateDisplay(e.date),
      sanitizePdfText(e.workLabel || e.quality),
      e.kind === 'saree' ? `${formatQty(e.pieces)} pcs` : `${formatQty(e.meter)} m`,
      formatRupeesPdf(e.rateSnapshot),
      formatRupeesPdf(e.earning),
    ]),
    theme: 'grid',
    styles: {
      fontSize: 10,
      cellPadding: 7,
      textColor: [27, 36, 48],
      lineColor: [226, 229, 234],
    },
    headStyles: {
      fillColor: [238, 241, 244],
      textColor: [27, 36, 48],
      fontStyle: 'bold',
    },
    margin: { left: 36, right: 36 },
  });

  let y = (doc.lastAutoTable?.finalY || 160) + 22;

  autoTable(doc, {
    startY: y,
    head: [['Total Meter', 'Saree Pieces', 'Total Earning', 'Advance Given', 'Paid', 'Balance to Pay']],
    body: [[
      `${formatQty(totals.totalMeter)} m`,
      `${formatQty(totals.totalPieces || 0)} pcs`,
      formatRupeesPdf(totals.totalEarning),
      formatRupeesPdf(totals.advanceGiven),
      formatRupeesPdf(totals.paid),
      formatRupeesPdf(totals.balanceToPay),
    ]],
    theme: 'grid',
    styles: {
      fontSize: 11,
      cellPadding: 8,
      fontStyle: 'bold',
      textColor: [27, 36, 48],
      lineColor: [226, 229, 234],
    },
    headStyles: {
      fillColor: [230, 242, 244],
      textColor: [15, 92, 110],
      fontStyle: 'bold',
    },
    margin: { left: 36, right: 36 },
  });

  if (transactions.length > 0) {
    y = (doc.lastAutoTable?.finalY || y) + 24;
    autoTable(doc, {
      startY: y,
      head: [['Date', 'Type', 'Amount', 'Note']],
      body: transactions.map((t) => [
        formatDateDisplay(t.date),
        t.type === 'advance' ? 'Advance Given' : 'Money Paid',
        formatRupeesPdf(t.amount),
        t.note || '-',
      ]),
      theme: 'grid',
      styles: { fontSize: 10, cellPadding: 6, textColor: [27, 36, 48] },
      headStyles: { fillColor: [238, 241, 244], textColor: [27, 36, 48], fontStyle: 'bold' },
      margin: { left: 36, right: 36 },
    });
  }

  doc.save(`Hisab-${karigar.name.replace(/\s+/g, '-')}-${monthLabel.replace(/\s+/g, '-')}.pdf`);
};

export const exportYarnBillPdf = ({ bill, party }) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  drawBrandHeader(doc, 'Yarn Purchase Bill', `Bill No: ${bill.billNo}`);

  const details = [
    ['Bill No', bill.billNo],
    ['Date', formatDateDisplay(bill.date)],
    ['Party Name', party?.name || '-'],
    ['GST Number', party?.gst || 'Not Provided'],
    ['Mobile', party?.mobile || '-'],
    ['Party Bill No', bill.billNumber || '-'],
    ['Yarn Quality', bill.quality],
    ['Quantity', `${formatQty(bill.kg)} KG`],
    ['Rate per KG', formatRupeesPdf(bill.rate)],
    ['Total Amount', formatRupeesPdf(bill.total)],
    ['Paid Amount', formatRupeesPdf(bill.paid)],
    ['Balance', formatRupeesPdf(bill.balance)],
    ['Due Date', bill.dueDate ? formatDateDisplay(bill.dueDate) : '-'],
    ['Remarks', bill.remarks || '-'],
  ];

  autoTable(doc, {
    startY: 140,
    head: [['Field', 'Details']],
    body: details.map(([k, v]) => [k, sanitizePdfText(v)]),
    theme: 'grid',
    styles: { fontSize: 11, cellPadding: 8, textColor: [27, 36, 48], lineColor: [226, 229, 234], lineWidth: 0.75 },
    headStyles: { fillColor: [238, 241, 244], textColor: [27, 36, 48], fontStyle: 'bold' },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 160 } },
    margin: { left: 36, right: 36 },
  });

  doc.save(`Yarn-Bill-${bill.billNo}.pdf`);
};

// Generic bill PDF: details table + optional item table (used by Challan PDF)
export const exportBillPdf = ({ title, subtitle, details = [], itemHead, itemRows = [], filename }) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  drawBrandHeader(doc, title, subtitle);
  autoTable(doc, {
    startY: 140,
    head: [['Field', 'Details']],
    body: details.map(([k, v]) => [k, sanitizePdfText(v)]),
    theme: 'grid',
    styles: { fontSize: 11, cellPadding: 7, textColor: [27, 36, 48], lineColor: [226, 229, 234], lineWidth: 0.75 },
    headStyles: { fillColor: [238, 241, 244], textColor: [27, 36, 48], fontStyle: 'bold' },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 160 } },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row?.raw?.[0] === 'Final Grand Total') {
        data.cell.styles.fillColor = [230, 242, 244];
        data.cell.styles.textColor = [15, 92, 110];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 12;
      }
    },
    margin: { left: 36, right: 36 },
  });
  if (itemHead && itemRows.length > 0) {
    autoTable(doc, {
      startY: (doc.lastAutoTable?.finalY || 160) + 20,
      head: [itemHead.map(sanitizePdfText)],
      body: itemRows.map((r) => r.map(sanitizePdfText)),
      theme: 'grid',
      styles: { fontSize: 10, cellPadding: 6, textColor: [27, 36, 48], lineColor: [226, 229, 234] },
      headStyles: { fillColor: [238, 241, 244], textColor: [27, 36, 48], fontStyle: 'bold' },
      margin: { left: 36, right: 36 },
    });
  }
  doc.save(filename);
};
