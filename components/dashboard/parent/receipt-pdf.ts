export interface FeeReceiptPdfInput {
  schoolName: string;
  schoolCode?: string;
  schoolAddress?: string;
  schoolPhone?: string;
  schoolEmail?: string;
  studentName: string;
  admissionNumber?: string;
  rollNumber?: string;
  className?: string;
  parentName?: string;
  invoiceTitle: string;
  term: string;
  category: string;
  amount: number;
  dueDate: string;
  paidDate: string;
  paymentMethod: string;
  receiptNumber: string;
}

function pdfEscape(raw: string): string {
  const ascii = raw.replace(/[^\x20-\x7E]/g, ' ');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function approxTextWidth(text: string, fontSize: number, bold = false): number {
  const factor = bold ? 0.56 : 0.52;
  return text.length * fontSize * factor;
}

function buildOfficialFeeReceiptPdfBytes(data: FeeReceiptPdfInput): Uint8Array {
  const ops: string[] = [];

  const rect = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill?: [number, number, number],
    stroke?: [number, number, number],
    lineWidth = 1
  ) => {
    ops.push('q');
    if (fill) ops.push(`${fill[0]} ${fill[1]} ${fill[2]} rg`);
    if (stroke) {
      ops.push(`${lineWidth} w`);
      ops.push(`${stroke[0]} ${stroke[1]} ${stroke[2]} RG`);
    }
    const mode = fill && stroke ? 'B' : fill ? 'f' : 'S';
    ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${mode}`);
    ops.push('Q');
  };

  const line = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stroke: [number, number, number] = [0.85, 0.87, 0.9],
    lineWidth = 0.75
  ) => {
    ops.push('q');
    ops.push(`${lineWidth} w`);
    ops.push(`${stroke[0]} ${stroke[1]} ${stroke[2]} RG`);
    ops.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    ops.push('Q');
  };

  const text = (
    x: number,
    y: number,
    value: string,
    size = 10,
    bold = false,
    color: [number, number, number] = [0.1, 0.12, 0.16]
  ) => {
    const fontKey = bold ? '/F2' : '/F1';
    ops.push('BT');
    ops.push(`${fontKey} ${size} Tf`);
    ops.push(`${color[0]} ${color[1]} ${color[2]} rg`);
    ops.push(`1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`);
    ops.push(`(${pdfEscape(value)}) Tj`);
    ops.push('ET');
  };

  const rightText = (
    rightX: number,
    y: number,
    value: string,
    size = 10,
    bold = false,
    color: [number, number, number] = [0.1, 0.12, 0.16]
  ) => {
    const estWidth = approxTextWidth(value, size, bold);
    text(Math.max(36, rightX - estWidth), y, value, size, bold, color);
  };

  // Page outer border (A4: 595 x 842)
  rect(36, 42, 523, 758, [1, 1, 1], [0.82, 0.84, 0.88], 1);

  // Dark Navy Letterhead Banner
  rect(36, 706, 523, 94, [0.06, 0.09, 0.16]);
  // Accent strip
  rect(36, 702, 523, 4, [0.92, 0.35, 0.05]);

  text(56, 766, (data.schoolName || 'School Institution').toUpperCase(), 16, true, [1, 1, 1]);
  const subParts = [
    data.schoolCode ? `Code: ${data.schoolCode}` : '',
    data.schoolAddress || '',
    data.schoolPhone ? `Tel: ${data.schoolPhone}` : '',
  ].filter(Boolean);
  text(
    56,
    746,
    subParts.join('  |  ') || 'Official School Fee Management & Accounts Department',
    8.5,
    false,
    [0.78, 0.82, 0.88]
  );
  if (data.schoolEmail) {
    text(56, 732, `Email: ${data.schoolEmail}`, 8.5, false, [0.78, 0.82, 0.88]);
  }

  // Right-side title & PAID stamp pill
  rightText(540, 766, 'OFFICIAL FEE RECEIPT', 12, true, [1, 1, 1]);
  rect(476, 730, 64, 22, [0.06, 0.72, 0.5]);
  text(493, 737, 'PAID', 10, true, [1, 1, 1]);

  // Receipt metadata bar
  rect(56, 636, 483, 48, [0.97, 0.98, 0.99], [0.88, 0.9, 0.93], 0.75);
  text(68, 667, 'RECEIPT NUMBER', 7.5, true, [0.45, 0.49, 0.56]);
  text(68, 650, data.receiptNumber, 10.5, true, [0.08, 0.1, 0.14]);

  text(204, 667, 'PAYMENT DATE', 7.5, true, [0.45, 0.49, 0.56]);
  text(204, 650, data.paidDate, 10, false, [0.08, 0.1, 0.14]);

  text(328, 667, 'PAYMENT METHOD', 7.5, true, [0.45, 0.49, 0.56]);
  text(328, 650, data.paymentMethod, 10, false, [0.08, 0.1, 0.14]);

  text(452, 667, 'ACADEMIC TERM', 7.5, true, [0.45, 0.49, 0.56]);
  text(452, 650, data.term, 10, false, [0.08, 0.1, 0.14]);

  // Student & Guardian Info Card
  text(56, 610, 'STUDENT & GUARDIAN INFORMATION', 9, true, [0.25, 0.29, 0.36]);
  rect(56, 514, 483, 88, [1, 1, 1], [0.88, 0.9, 0.93], 0.75);

  text(70, 582, 'Student Name:', 9, true, [0.4, 0.44, 0.5]);
  text(158, 582, data.studentName || 'Student', 9.5, true, [0.08, 0.1, 0.14]);

  text(70, 560, 'Admission No:', 9, true, [0.4, 0.44, 0.5]);
  text(158, 560, data.admissionNumber || 'N/A', 9.5, false, [0.08, 0.1, 0.14]);

  text(70, 538, 'Parent / Guardian:', 9, true, [0.4, 0.44, 0.5]);
  text(158, 538, data.parentName || 'Parent', 9.5, false, [0.08, 0.1, 0.14]);

  text(318, 582, 'Class & Section:', 9, true, [0.4, 0.44, 0.5]);
  text(404, 582, data.className || 'N/A', 9.5, true, [0.08, 0.1, 0.14]);

  text(318, 560, 'Roll Number:', 9, true, [0.4, 0.44, 0.5]);
  text(404, 560, data.rollNumber || 'N/A', 9.5, false, [0.08, 0.1, 0.14]);

  text(318, 538, 'Due Date:', 9, true, [0.4, 0.44, 0.5]);
  text(404, 538, data.dueDate, 9.5, false, [0.08, 0.1, 0.14]);

  // Fee Breakdown Table
  text(56, 486, 'FEE PARTICULARS & PAYMENT BREAKDOWN', 9, true, [0.25, 0.29, 0.36]);

  // Table header
  rect(56, 452, 483, 26, [0.94, 0.95, 0.97], [0.84, 0.86, 0.9], 0.75);
  text(68, 461, 'Description', 8.5, true, [0.2, 0.24, 0.3]);
  text(255, 461, 'Category', 8.5, true, [0.2, 0.24, 0.3]);
  text(350, 461, 'Term', 8.5, true, [0.2, 0.24, 0.3]);
  rightText(526, 461, 'Amount', 8.5, true, [0.2, 0.24, 0.3]);

  // Table row
  rect(56, 412, 483, 40, [1, 1, 1], [0.88, 0.9, 0.93], 0.75);
  text(68, 428, data.invoiceTitle, 10, true, [0.08, 0.1, 0.14]);
  text(255, 428, data.category, 9.5, false, [0.25, 0.29, 0.35]);
  text(350, 428, data.term, 9.5, false, [0.25, 0.29, 0.35]);
  const formattedAmt = `$${data.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  rightText(526, 428, formattedAmt, 10, true, [0.08, 0.1, 0.14]);

  // Summary box
  rect(318, 344, 221, 52, [0.93, 0.99, 0.96], [0.65, 0.89, 0.78], 0.9);
  text(332, 376, 'Subtotal', 9, false, [0.25, 0.35, 0.3]);
  rightText(526, 376, formattedAmt, 9, false, [0.25, 0.35, 0.3]);
  line(332, 368, 526, 368, [0.65, 0.89, 0.78], 0.6);
  text(332, 353, 'TOTAL PAID', 10.5, true, [0.04, 0.48, 0.3]);
  rightText(526, 353, formattedAmt, 11, true, [0.04, 0.48, 0.3]);

  // Footer & signature
  line(56, 138, 539, 138, [0.85, 0.87, 0.9], 0.75);
  text(
    56,
    118,
    'This is an official computer-generated fee receipt issued by the School Accounts Department.',
    8,
    false,
    [0.45, 0.49, 0.56]
  );
  text(56, 104, `Generated on ${new Date().toISOString().slice(0, 10)}`, 8, false, [0.45, 0.49, 0.56]);

  line(392, 96, 534, 96, [0.35, 0.39, 0.45], 0.8);
  text(406, 82, 'Authorized Signatory', 8.5, true, [0.25, 0.29, 0.35]);
  text(412, 70, 'School Accounts Office', 7.5, false, [0.45, 0.49, 0.56]);

  const contentStream = ops.join('\n');
  const encoder = new TextEncoder();
  const streamByteLen = encoder.encode(contentStream).length;

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamByteLen} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  const header = '%PDF-1.4\n';
  const chunks: string[] = [header];
  const offsets: number[] = [];
  let byteOffset = encoder.encode(header).length;

  for (const obj of objects) {
    offsets.push(byteOffset);
    chunks.push(obj);
    byteOffset += encoder.encode(obj).length;
  }

  const xrefStart = byteOffset;
  const xrefLines: string[] = [`xref\n0 ${objects.length + 1}\n`, '0000000000 65535 f \n'];
  for (const off of offsets) {
    xrefLines.push(`${String(off).padStart(10, '0')} 00000 n \n`);
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(xrefLines.join(''), trailer);

  return encoder.encode(chunks.join(''));
}

export function downloadFeeReceiptPdf(data: FeeReceiptPdfInput): void {
  const bytes = buildOfficialFeeReceiptPdfBytes(data);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${data.receiptNumber || 'fee_receipt'}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
