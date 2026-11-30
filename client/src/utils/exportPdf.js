import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDateDisplay } from './dateUtils';
import { formatQty, formatRupeesPdf } from './formatters';
import { DC_GROUPS_PER_PAGE, DC_ROWS_PER_GROUP, buildDcPages, formatDcDate, formatDcMeter } from './deliveryChallan';
import { amountInWords, formatInvoiceMoney, invoiceRows } from './taxInvoice';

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
  doc.text('Textile - Loom Factory Manager', 36, 34);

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
  filename = 'textile-report.pdf',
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
// Bill PDF on a single A4 page: details are shown two pairs per row (Field | Details | Field | Details)
// and the Final Grand Total gets its own highlighted full-width row.
export const exportBillPdf = ({ title, subtitle, details = [], itemHead, itemRows = [], filename }) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  drawBrandHeader(doc, title, subtitle);
  const grand = details.find(([k]) => k === 'Final Grand Total');
  const rest = details.filter(([k]) => k !== 'Final Grand Total');
  const body = [];
  for (let i = 0; i < rest.length; i += 2) {
    const [k1, v1] = rest[i];
    const [k2, v2] = rest[i + 1] || ['', ''];
    body.push([k1, sanitizePdfText(v1), k2, sanitizePdfText(v2)]);
  }
  if (grand) body.push([{ content: 'Final Grand Total', styles: { halign: 'left' } }, { content: sanitizePdfText(grand[1]), colSpan: 3 }]);

  // Shrink text a little when there are many item rows, so the page never overflows
  const compact = itemRows.length > 12;
  autoTable(doc, {
    startY: 134,
    head: [['Field', 'Details', 'Field', 'Details']],
    body,
    theme: 'grid',
    pageBreak: 'avoid',
    styles: { fontSize: compact ? 8.5 : 9.5, cellPadding: compact ? 3.5 : 4.5, textColor: [27, 36, 48], lineColor: [226, 229, 234], lineWidth: 0.75, overflow: 'linebreak' },
    headStyles: { fillColor: [238, 241, 244], textColor: [27, 36, 48], fontStyle: 'bold' },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 112 }, 2: { fontStyle: 'bold', cellWidth: 100 } },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === body.length - 1 && grand) {
        data.cell.styles.fillColor = [230, 242, 244];
        data.cell.styles.textColor = [15, 92, 110];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = compact ? 10 : 11;
      }
    },
    margin: { left: 36, right: 36 },
  });
  if (itemHead && itemRows.length > 0) {
    autoTable(doc, {
      startY: (doc.lastAutoTable?.finalY || 160) + 14,
      head: [itemHead.map(sanitizePdfText)],
      body: itemRows.map((r) => r.map(sanitizePdfText)),
      theme: 'grid',
      styles: { fontSize: compact ? 8 : 9.5, cellPadding: compact ? 3 : 4.5, textColor: [27, 36, 48], lineColor: [226, 229, 234] },
      headStyles: { fillColor: [238, 241, 244], textColor: [27, 36, 48], fontStyle: 'bold' },
      margin: { left: 36, right: 36, bottom: 24 },
    });
  }
  doc.save(filename);
};

// ---------- Delivery Challan (separate layout from the Challan Bill PDF above) ----------
// Same look as the printed challan: courier font, dashed lines, 5 SrNo/Meter groups per page.
export const exportDeliveryChallanPdf = ({ challan, factory, filename }) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  const pageW = 595.28;
  const x0 = 30;
  const x1 = pageW - 30;
  const cx = pageW / 2;
  const lh = 13;
  const f = factory || {};
  const up = (v) => sanitizePdfText(String(v || '').toUpperCase());

  const dash = (y, from = x0, to = x1) => {
    doc.setLineDashPattern([3, 2], 0);
    doc.setLineWidth(0.8);
    doc.line(from, y, to, y);
    doc.setLineDashPattern([], 0);
  };
  const font = (size, bold = false) => {
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
  };

  // Cloth: 60 meters per page (5 groups). Saree: 30 item rows per page.
  const isSaree = challan.itemType === 'saree';
  const sareeRows = (challan.sareeItems || []).map((it, i) => ({ ...it, srNo: i + 1 }));
  const pages = isSaree
    ? Array.from({ length: Math.max(1, Math.ceil(sareeRows.length / 30)) }, (_, p) => ({ items: sareeRows.slice(p * 30, p * 30 + 30) }))
    : buildDcPages(challan.pieces);
  const addressLines = String(challan.partyAddress || '').split(/\r?\n/).filter(Boolean);
  const groupW = (x1 - x0) / DC_GROUPS_PER_PAGE;

  pages.forEach((page, pageIndex) => {
    if (pageIndex > 0) doc.addPage();
    doc.setTextColor(0, 0, 0);
    let y = 40;

    if (f.tagline) {
      font(10, true);
      doc.text(sanitizePdfText(f.tagline), cx, y, { align: 'center' });
      y += 16;
    }
    font(15, true);
    doc.text(up(f.name), cx, y, { align: 'center' });
    y += 14;
    if (f.address) {
      font(9.5);
      doc.text(sanitizePdfText(f.address), cx, y, { align: 'center', maxWidth: x1 - x0 });
      y += lh;
    }
    font(9.5, true);
    if (f.gst) doc.text(sanitizePdfText(`GST NO.: ${f.gst}`), x0, y);
    if (f.pan) doc.text(sanitizePdfText(`PAN No.: ${f.pan}`), x1, y, { align: 'right' });

    // ----[DELIVERY CHALLAN]----
    y += 18;
    font(10.5, true);
    const title = '[DELIVERY CHALLAN]';
    const tw = doc.getTextWidth(title);
    doc.text(title, cx, y, { align: 'center' });
    dash(y - 3.5, x0, cx - tw / 2 - 4);
    dash(y - 3.5, cx + tw / 2 + 4, x1);

    // Party (left) + challan info (right)
    y += 16;
    const top = y;
    font(10);
    doc.text('M/s.', x0, y);
    font(10, true);
    doc.text(up(challan.partyName), x0 + 42, y, { maxWidth: 250 });
    font(9.5);
    const partyLines = [...addressLines.map((l) => l.toUpperCase()), ...(challan.partyGst ? [`GST No.- ${challan.partyGst}`] : [])];
    partyLines.forEach((line, i) => doc.text(sanitizePdfText(line), x0 + 42, top + lh * (i + 1), { maxWidth: 250 }));

    const infoX = 335;
    const info = [
      ['Challan No.', String(challan.challanNo || ''), true],
      ['Date', formatDcDate(challan.date), true],
      ['HSN Code', challan.hsnCode || '-', false],
      ['Broker', up(challan.brokerName || '-'), true],
    ];
    info.forEach(([label, value, bold], i) => {
      font(10, label === 'Broker');
      doc.text(label, infoX, top + lh * i);
      font(10);
      doc.text(':', infoX + 78, top + lh * i);
      font(10, bold);
      doc.text(sanitizePdfText(value), infoX + 88, top + lh * i);
    });
    y = top + lh * Math.max(info.length - 1, partyLines.length) + 9;

    if (isSaree) {
      // Saree: SrNo | Design No | Quality | Pcs
      dash(y);
      y += 14;
      font(10);
      doc.text('Item :', x0, y);
      font(10, true);
      doc.text('SAREE', x0 + 48, y);
      doc.text(String(challan.totalPieces), x1, y, { align: 'right' });
      font(10);
      doc.text('Total Pcs :', x1 - doc.getTextWidth(String(challan.totalPieces)) - 72, y);
      y += 8;
      dash(y);
      y += 13;
      font(10, true);
      doc.text('SrNo', x0 + 34, y, { align: 'right' });
      doc.text('Design No', x0 + 52, y);
      doc.text('Quality', x0 + 200, y);
      doc.text('Pcs', x1 - 6, y, { align: 'right' });
      y += 6;
      dash(y);
      font(10);
      page.items.forEach((it) => {
        y += lh;
        doc.text(String(it.srNo), x0 + 34, y, { align: 'right' });
        doc.text(up(it.designNo), x0 + 52, y, { maxWidth: 140 });
        doc.text(up(it.quality), x0 + 200, y, { maxWidth: 250 });
        doc.text(String(it.qty), x1 - 6, y, { align: 'right' });
      });
      y += 8;
      dash(y);
      y += 14;
      font(10.5, true);
      doc.text(pages.length > 1 ? 'Page Total' : 'Total', x0, y);
      doc.text(String(page.items.reduce((s, it) => s + Number(it.qty || 0), 0)), x1 - 6, y, { align: 'right' });
      y += 7;
      dash(y);
    } else {
    // Quality / Total Pcs / Meters
    dash(y);
    y += 14;
    font(10);
    doc.text('Quality :', x0, y);
    font(10, true);
    doc.text(up(challan.quality), x0 + 66, y);
    const meterText = formatDcMeter(challan.totalMeters);
    doc.text(meterText, x1, y, { align: 'right' });
    font(10);
    const meterLabelX = x1 - doc.getTextWidth(meterText) - 70;
    doc.text('Meters :', meterLabelX, y);
    font(10, true);
    doc.text(String(challan.totalPieces), meterLabelX - 20, y, { align: 'right' });
    font(10);
    doc.text('Total Pcs :', meterLabelX - 112, y);
    y += 8;
    dash(y);

    // 5 side-by-side SrNo / Meter groups
    y += 13;
    font(10, true);
    page.groups.forEach((_, g) => {
      const gx = x0 + g * groupW;
      doc.text('SrNo', gx + 36, y, { align: 'right' });
      doc.text('Meter', gx + groupW - 8, y, { align: 'right' });
    });
    y += 6;
    dash(y);
    y += 12;
    font(10);
    for (let r = 0; r < DC_ROWS_PER_GROUP; r += 1) {
      page.groups.forEach((group, g) => {
        const p = group.rows[r];
        if (!p) return;
        const gx = x0 + g * groupW;
        doc.text(String(p.srNo), gx + 36, y, { align: 'right' });
        doc.text(formatDcMeter(p.meter), gx + groupW - 8, y, { align: 'right' });
      });
      y += lh;
    }
    y -= 6;
    dash(y);
    y += 14;
    font(10.5, true);
    doc.text('Total', x0, y);
    page.groups.forEach((group, g) => {
      if (!group.rows.length) return;
      doc.text(formatDcMeter(group.total), x0 + (g + 1) * groupW - 8, y, { align: 'right' });
    });
    y += 7;
    dash(y);
    }

    // Signatures
    y += 20;
    font(10.5, true);
    doc.text(sanitizePdfText(`For ${up(f.name)}`), x1, y, { align: 'right' });
    y += 42;
    font(10);
    doc.text('Authorised Signatory', x1, y, { align: 'right' });
    doc.text('Received with Goods condition ____________', x0, y);
    if (pages.length > 1) {
      font(8);
      doc.text(`Page ${pageIndex + 1} of ${pages.length}`, x1, y + 16, { align: 'right' });
    }
  });

  doc.save(filename || `Delivery-Challan-${challan.challanNo}.pdf`);
};

// ---------- Tax Invoice (Challan Bill made from a Delivery Challan) ----------
export const exportTaxInvoicePdf = ({ bill, dc, factory, filename }) => {
  const doc = new jsPDF('p', 'pt', 'a4');
  const pageW = 595.28;
  const pageH = 841.89;
  const x0 = 34;
  const x1 = pageW - 34;
  const cx = pageW / 2;
  const lh = 13;
  const f = factory || {};
  const d = dc || {};
  const rows = invoiceRows(bill, d);
  const pcs = rows.reduce((s, r) => s + Number(r.pcs || 0), 0);
  const qty = Math.round(rows.reduce((s, r) => s + Number(r.qty || 0), 0) * 100) / 100;
  const allPcs = rows.length > 0 && rows.every((r) => r.unit === 'Pcs');
  const half = Math.round(((bill.gstRate || 0) / 2) * 100) / 100;
  const up = (v) => sanitizePdfText(String(v || '').toUpperCase());
  const t = (v) => sanitizePdfText(v);
  const m2 = (v) => (Math.round(Number(v || 0) * 100) / 100).toFixed(2);
  const font = (size, bold = false) => {
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
  };
  const dash = (y, from = x0, to = x1) => {
    doc.setLineDashPattern([3, 2], 0);
    doc.setLineWidth(0.8);
    doc.line(from, y, to, y);
    doc.setLineDashPattern([], 0);
  };

  doc.setTextColor(0, 0, 0);
  doc.setLineWidth(1);
  doc.rect(22, 22, pageW - 44, pageH - 44);

  let y = 44;
  if (f.tagline) {
    font(11, true);
    doc.text(t(f.tagline), cx, y, { align: 'center' });
    y += 17;
  }
  font(15, true);
  doc.text('TAX INVOICE', cx, y, { align: 'center' });
  font(11, true);
  doc.text('ORIGINAL', x1, y + 6, { align: 'right' });
  y += 26;
  font(24, true);
  doc.text(up(f.name), cx, y, { align: 'center' });
  y += 15;
  font(10);
  if (f.address) {
    const lines = doc.splitTextToSize(t(f.address), x1 - x0 - 80);
    lines.forEach((line) => {
      doc.text(line, cx, y, { align: 'center' });
      y += lh;
    });
  }
  y += 2;
  dash(y);
  y += 14;
  font(10.5, true);
  if (f.gst) doc.text(t(`GST No. : ${f.gst}`), x0, y);
  font(10.5);
  if (f.phone) doc.text(t(`Phones : ${f.phone}`), x1, y, { align: 'right' });
  if (f.pan) {
    y += lh;
    doc.text(t(`PAN No. : ${f.pan}`), x0, y);
  }
  y += 8;
  dash(y);

  // Receiver (left) | Invoice info (right)
  y += 14;
  const top = y;
  const midX = cx - 6;
  font(10);
  doc.text('Details of Receiver (Billed to)', x0, y);
  y += lh + 1;
  font(10.5, true);
  doc.text(up(d.partyName || bill.partyName), x0, y);
  font(10);
  const leftLines = [
    ...String(d.partyAddress || '').split(/\r?\n/).filter(Boolean),
    ...(d.partyState || d.partyStateCode ? [`State : ${d.partyState || '-'}   Code : ${d.partyStateCode || '-'}`] : []),
    ...(d.partyGst || bill.party?.gst ? [`GST No. : ${d.partyGst || bill.party?.gst}`] : []),
    ...(d.partyPan ? [`PAN     : ${d.partyPan}`] : []),
  ];
  leftLines.forEach((line) => {
    y += lh;
    doc.text(t(line), x0, y, { maxWidth: midX - x0 - 6 });
  });
  const leftBottom = y;

  const rx = midX + 8;
  const right = [
    ['Invoice No.', String(bill.challanNo || ''), `Date : ${formatDcDate(bill.date)}`],
    ['Challan No.', String(d.challanNo || '-'), `Date : ${formatDcDate(d.date)}`],
    ['Order No.', d.orderNo || '-', ''],
    ['Order Date', d.orderDate ? formatDcDate(d.orderDate) : '-', ''],
  ];
  right.forEach(([k, v, extra], i) => {
    const yy = top + lh * i;
    doc.text(k, rx, yy);
    doc.text(t(`: ${v}`), rx + 80, yy);
    if (extra) doc.text(t(extra), x1, yy, { align: 'right' });
  });
  const blockBottom = Math.max(leftBottom, top + lh * 5);
  doc.text('Broker    :', rx, blockBottom);
  font(10, true);
  doc.text(up(d.brokerName || bill.brokerName || '-'), rx + 80, blockBottom);
  doc.setLineWidth(0.8);
  doc.line(midX, top - 10, midX, blockBottom + 4);
  y = blockBottom + 10;
  dash(y);

  // Transport line
  y += 14;
  font(10);
  doc.text(t(`L.R.No. : ${d.lrNo || bill.lrNo || '-'}`), x0, y);
  doc.text(t(`L.R.Dt. : ${d.lrDate ? formatDcDate(d.lrDate) : '-'}`), cx - 40, y);
  doc.text(t(`Vehicle No. : ${d.vehicleNo || bill.vehicleNo || '-'}`), x1, y, { align: 'right' });
  y += lh + 2;
  doc.text(t(`Destination : ${d.destination || '-'}`), x0, y);
  doc.text(t(`Transport : ${d.transportName || bill.transportName || '-'}`), cx - 10, y);
  y += 8;
  dash(y);

  // Items
  const cols = { hsn: x0 + 230, pcs: x0 + 275, qty: x0 + 345, unit: x0 + 358, rate: x0 + 445, rs: x1 };
  y += 14;
  font(10, true);
  doc.text('Description', x0, y);
  doc.text('HSN Code', cols.hsn, y, { align: 'right' });
  doc.text('Pcs', cols.pcs, y, { align: 'right' });
  doc.text('Quantity', cols.qty, y, { align: 'right' });
  doc.text('Unit', cols.unit, y);
  doc.text('Rate', cols.rate, y, { align: 'right' });
  doc.text('Rs.', cols.rs, y, { align: 'right' });
  y += 7;
  dash(y);
  // One line per item (cloth = 1 line, saree = 1 line per design)
  rows.forEach((row, i) => {
    y += i === 0 ? 15 : lh + 2;
    font(10);
    doc.text(up(row.desc), x0, y, { maxWidth: 175 });
    doc.text(t(d.hsnCode || '-'), cols.hsn, y, { align: 'right' });
    doc.text(String(row.pcs || '-'), cols.pcs, y, { align: 'right' });
    doc.text(row.unit === 'Pcs' ? String(row.qty) : formatDcMeter(row.qty), cols.qty, y, { align: 'right' });
    doc.text(row.unit, cols.unit, y);
    doc.text(m2(row.rate), cols.rate, y, { align: 'right' });
    font(10.5, true);
    doc.text(formatInvoiceMoney(row.amount), cols.rs, y, { align: 'right' });
  });

  // Summary block sits low on the page like the printed bill, but is pulled up when
  // terms / address are long so the whole invoice always stays on one A4 page.
  const termLines = f.terms
    ? (() => {
        font(8);
        const n = String(f.terms).split(/\r?\n/).flatMap((line) => doc.splitTextToSize(t(line), x1 - x0)).length;
        font(10);
        return n;
      })()
    : 0;
  const taxRows = bill.gstType === 'cgst_sgst' ? 2 : bill.gstType === 'igst' ? 1 : 0;
  const bottomBlock =
    15 + (taxRows ? 6 + taxRows * (lh + 1) : 0) + lh + 8 + 8 + 15 + lh + 2 + 9 + (f.terms ? 13 + termLines * 11 + 8 : 0) + 16 + 46;
  const pageBottom = pageH - 40;
  y = Math.max(y + 24, Math.min(520, pageBottom - bottomBlock));
  dash(y, x1 - 90, x1);
  y += 15;
  font(10.5);
  doc.text('Total Rs.', x1 - 125, y, { align: 'right' });
  font(10.5, true);
  doc.text(formatInvoiceMoney(bill.basicAmount), x1, y, { align: 'right' });
  font(10);
  const taxRow = (label, pct, amt) => {
    y += lh + 1;
    doc.text(label, x1 - 230, y);
    doc.text(`${pct}%`, x1 - 110, y, { align: 'right' });
    doc.text(m2(amt), x1, y, { align: 'right' });
  };
  if (bill.gstType === 'cgst_sgst') {
    y += 6;
    taxRow('+ CGST', half.toFixed(2), bill.cgstAmount);
    taxRow('+ SGST', half.toFixed(2), bill.sgstAmount);
  } else if (bill.gstType === 'igst') {
    y += 6;
    taxRow('+ IGST', Number(bill.gstRate || 0).toFixed(2), bill.igstAmount);
  }
  y += lh + 8;
  doc.text('Rounded Off', x1 - 125, y, { align: 'right' });
  font(10, true);
  doc.text(m2(bill.roundOff || 0), x1, y, { align: 'right' });
  y += 8;
  dash(y);
  y += 15;
  font(10.5);
  doc.text('Total', cols.hsn, y, { align: 'right' });
  doc.text(String(pcs || ''), cols.pcs, y, { align: 'right' });
  doc.text(allPcs ? String(qty) : formatDcMeter(qty), cols.qty, y, { align: 'right' });
  doc.text('Rs.', cols.rate, y, { align: 'right' });
  font(11, true);
  doc.text(formatInvoiceMoney(bill.grandTotal), x1, y, { align: 'right' });
  y += lh + 2;
  font(10);
  doc.text(t(`Rupees : ${amountInWords(bill.grandTotal)}`), x0, y, { maxWidth: x1 - x0 });
  y += 9;
  dash(y);

  if (f.terms) {
    y += 13;
    doc.text('TERMS :', x0, y);
    font(8);
    String(f.terms)
      .split(/\r?\n/)
      .flatMap((line) => doc.splitTextToSize(t(line), x1 - x0))
      .forEach((line) => {
        y += 11;
        doc.text(line, x0, y);
      });
    y += 8;
    font(10);
    dash(y);
  }

  y += 16;
  font(10);
  doc.text('E. & O. E.', x0, y);
  font(12, true);
  doc.text(up(`For ${f.name || ''}`), x1, y, { align: 'right' });
  y = Math.min(Math.max(y + 46, pageH - 60), pageBottom);
  font(10.5);
  doc.text('Received', x0, y);
  doc.text('Prepared by', cx, y, { align: 'center' });
  doc.text('Authorised Signatory', x1, y, { align: 'right' });

  doc.save(filename || `Tax-Invoice-${bill.challanNo}.pdf`);
};
