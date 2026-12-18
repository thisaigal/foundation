import { strToU8, zipSync } from 'fflate';

const escapeXml = (value) => String(value ?? '')
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const columnName = (index) => {
  let value = index + 1;
  let name = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
};

const cellXml = (reference, value) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<c r="${reference}"><v>${value}</v></c>`;
  }
  return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
};

const worksheetXml = (headers, rows) => {
  const data = [headers, ...rows];
  const sheetRows = data.map((row, rowIndex) => {
    const rowNumber = rowIndex + 1;
    const cells = row.map((value, columnIndex) => (
      cellXml(`${columnName(columnIndex)}${rowNumber}`, value)
    )).join('');
    return `<row r="${rowNumber}">${cells}</row>`;
  }).join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${sheetRows}</sheetData>
</worksheet>`;
};

const buildXlsxBytes = (sheets) => {
  const overrides = sheets
    .map((_, idx) => `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
    .join('\n  ');

  const sheetTags = sheets
    .map((sheet, idx) => `<sheet name="${escapeXml(sheet.name.slice(0, 31))}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`)
    .join('\n    ');

  const relTags = sheets
    .map((_, idx) => `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`)
    .join('\n  ');

  const files = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  ${overrides}
</Types>`),
    '_rels/.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheetTags}
  </sheets>
</workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${relTags}
</Relationships>`)
  };

  sheets.forEach((sheet, idx) => {
    files[`xl/worksheets/sheet${idx + 1}.xml`] = strToU8(worksheetXml(sheet.headers, sheet.rows));
  });

  return zipSync(files, { level: 6 });
};

const triggerXlsxDownload = (bytes, filename) => {
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const formatDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString('en-IN');
};

function buildPaymentSheets(rawPayments = []) {
  const payments = Array.isArray(rawPayments) ? rawPayments : [];
  const paymentHeaders = [
    'Donation ID',
    'Unique Donor ID',
    'Who Paid (Donor Name)',
    'Donor Email',
    'Donor Phone',
    'Public Visibility',
    'Amount (INR)',
    'Frequency',
    'Donation Status',
    'Transaction Status',
    'Where Paid (Purpose)',
    'Where Paid (Campaign)',
    'Where Paid (Programme)',
    'Transaction ID',
    'Razorpay Order ID',
    'Razorpay Payment ID',
    'Paid / Created At (When)',
    'Verified At (When)'
  ];

  const mapRow = (p) => [
    p.donationId ?? p.id ?? '',
    p.donorUniqueId || '',
    p.donorName || '',
    p.donorEmail || '',
    p.donorPhone || '',
    p.anonymousPublic ? 'Anonymous Public' : 'Named Supporter',
    Number(p.amount || 0),
    p.frequency || 'ONE_TIME',
    p.donationStatus || p.status || 'PENDING',
    p.transactionStatus || p.paymentStatus || p.status || 'PENDING',
    p.purpose || 'General Humanitarian Support',
    p.campaign || '',
    p.programme || '',
    p.transactionId ?? '',
    p.gatewayOrderId || '',
    p.gatewayPaymentId || '',
    formatDateTime(p.createdAt),
    formatDateTime(p.verifiedAt)
  ];

  const verified = payments.filter((p) => (p.donationStatus || p.status) === 'SUCCESS');
  const pending = payments.filter((p) => (p.donationStatus || p.status) !== 'SUCCESS');
  const paymentRows = payments.map(mapRow);
  const verifiedRows = verified.map(mapRow);
  const pendingRows = pending.map(mapRow);
  const verifiedTotal = verified.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const pendingTotal = pending.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const byWhere = new Map();
  payments.forEach((p) => {
    const where = [p.campaign, p.programme, p.purpose].filter(Boolean).join(' · ') || 'General Humanitarian Support';
    const current = byWhere.get(where) || { where, verifiedCount: 0, verifiedAmount: 0, pendingCount: 0, pendingAmount: 0 };
    const amt = Number(p.amount || 0);
    if ((p.donationStatus || p.status) === 'SUCCESS') {
      current.verifiedCount += 1;
      current.verifiedAmount += amt;
    } else {
      current.pendingCount += 1;
      current.pendingAmount += amt;
    }
    byWhere.set(where, current);
  });

  const summaryHeaders = ['Category / Destination (Where)', 'Verified Count', 'Verified Amount (INR)', 'Pending Count', 'Pending Amount (INR)', 'Total Recorded (INR)'];
  const summaryRows = [
    ['ALL PAYMENTS TOTAL', verified.length, Number(verifiedTotal.toFixed(2)), pending.length, Number(pendingTotal.toFixed(2)), Number((verifiedTotal + pendingTotal).toFixed(2))],
    ['---', '---', '---', '---', '---', '---'],
    ...Array.from(byWhere.values()).map((entry) => [
      entry.where,
      entry.verifiedCount,
      Number(entry.verifiedAmount.toFixed(2)),
      entry.pendingCount,
      Number(entry.pendingAmount.toFixed(2)),
      Number((entry.verifiedAmount + entry.pendingAmount).toFixed(2))
    ])
  ];

  return [
    { name: 'Success Payments', headers: paymentHeaders, rows: verifiedRows },
    { name: 'Pending Payments', headers: paymentHeaders, rows: pendingRows },
    { name: 'All Payments', headers: paymentHeaders, rows: paymentRows },
    { name: 'Payment Summary', headers: summaryHeaders, rows: summaryRows }
  ];
}

function buildSignupsSheet(rawSignups = []) {
  const signups = Array.isArray(rawSignups) ? rawSignups : [];
  const signupHeaders = ['Unique / Member ID', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Signed Up At'];
  const signupRows = signups.map((s) => [
    s.memberId || s.uniqueId || '',
    s.fullName || '',
    s.email || '',
    s.phone || '',
    s.role || '',
    s.active ? 'Active' : 'Inactive',
    formatDateTime(s.signedUpAt || s.createdAt)
  ]);
  return { name: 'Users & Staff', headers: signupHeaders, rows: signupRows };
}

export function createPaymentsExcelWorkbook(payments) {
  return buildXlsxBytes(buildPaymentSheets(payments));
}

export function downloadPaymentsExcelWorkbook(payments, filePrefix = 'thisaigal-payment-details') {
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerXlsxDownload(createPaymentsExcelWorkbook(payments), `${filePrefix}-${dateTag}.xlsx`);
}

export function createSignupsExcelWorkbook(signups) {
  return buildXlsxBytes([buildSignupsSheet(signups)]);
}

export function downloadSignupsExcelWorkbook(signups) {
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerXlsxDownload(createSignupsExcelWorkbook(signups), `thisaigal-users-staff-${dateTag}.xlsx`);
}

export function createAdminReportWorkbook(report) {
  return buildXlsxBytes([
    ...buildPaymentSheets(report?.payments),
    buildSignupsSheet(report?.signups)
  ]);
}

export function downloadAdminReportWorkbook(report) {
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerXlsxDownload(createAdminReportWorkbook(report), `thisaigal-full-report-${dateTag}.xlsx`);
}
