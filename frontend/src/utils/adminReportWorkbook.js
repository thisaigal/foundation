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

const worksheetRelationship = (id, target) => (
  `<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="${target}"/>`
);

export function createAdminReportWorkbook(report) {
  const signups = Array.isArray(report?.signups) ? report.signups : [];
  const payments = Array.isArray(report?.payments) ? report.payments : [];

  const signupRows = signups.map((signup) => [
    signup.memberId,
    signup.fullName,
    signup.email,
    signup.phone,
    signup.role,
    signup.active ? 'Active' : 'Inactive',
    signup.signedUpAt
  ]);
  const paymentRows = payments.map((payment) => [
    payment.transactionId,
    payment.donationId,
    payment.donorName,
    payment.donorEmail,
    payment.donorPhone,
    Number(payment.amount || 0),
    payment.frequency,
    payment.donationStatus,
    payment.transactionStatus,
    payment.purpose,
    payment.campaign,
    payment.programme,
    payment.gatewayOrderId,
    payment.gatewayPaymentId,
    payment.createdAt,
    payment.verifiedAt
  ]);

  const signupHeaders = ['Member ID', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Signed Up At'];
  const paymentHeaders = [
    'Transaction ID',
    'Donation ID',
    'Donor Name',
    'Donor Email',
    'Donor Phone',
    'Amount (INR)',
    'Frequency',
    'Donation Status',
    'Transaction Status',
    'Purpose',
    'Campaign',
    'Programme',
    'Gateway Order ID',
    'Gateway Payment ID',
    'Created At',
    'Verified At'
  ];

  const files = {
    '[Content_Types].xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`),
    '_rels/.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`),
    'xl/workbook.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Signups" sheetId="1" r:id="rId1"/>
    <sheet name="Payments" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${worksheetRelationship(1, 'worksheets/sheet1.xml')}
  ${worksheetRelationship(2, 'worksheets/sheet2.xml')}
</Relationships>`),
    'xl/worksheets/sheet1.xml': strToU8(worksheetXml(signupHeaders, signupRows)),
    'xl/worksheets/sheet2.xml': strToU8(worksheetXml(paymentHeaders, paymentRows))
  };

  return zipSync(files, { level: 6 });
}

export function downloadAdminReportWorkbook(report) {
  const workbook = createAdminReportWorkbook(report);
  const blob = new Blob([workbook], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `trustconnect-admin-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
