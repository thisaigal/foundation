import { strToU8, zipSync } from 'fflate';

const SAFE_DATETIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true
});

function sanitizeXmlText(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    // Strip illegal XML 1.0 control chars and non-characters
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    // Replace unpaired UTF-16 surrogates cleanly
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
}

function escapeXml(value) {
  return sanitizeXmlText(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnIndexToLetter(index) {
  let col = index + 1;
  let result = '';
  while (col > 0) {
    const rem = (col - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    col = Math.floor((col - 1) / 26);
  }
  return result;
}

function formatDateValue(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return sanitizeXmlText(value);
  return SAFE_DATETIME_FORMATTER.format(d);
}

function sanitizeSheetNames(sheets) {
  const used = new Set();
  return sheets.map((sheet, idx) => {
    let base = sanitizeXmlText(sheet?.name || `Sheet ${idx + 1}`)
      .replace(/[\[\]:*?\/\\]/g, ' ')
      .replace(/^'+|'+$/g, '')
      .trim() || `Sheet ${idx + 1}`;
    base = base.slice(0, 31).trim() || `Sheet ${idx + 1}`;

    let candidate = base;
    let suffix = 2;
    while (used.has(candidate.toLowerCase())) {
      const tag = ` (${suffix})`;
      candidate = `${base.slice(0, Math.max(1, 31 - tag.length)).trim()}${tag}`;
      suffix += 1;
    }
    used.add(candidate.toLowerCase());
    return {
      ...sheet,
      name: candidate
    };
  });
}

function buildWorksheetXml(sheet, sheetIndex, sharedStrings) {
  const rows = Array.isArray(sheet.rows) && sheet.rows.length ? sheet.rows : [['No records available']];
  const maxCols = Math.max(1, ...rows.map((r) => (Array.isArray(r) ? r.length : 0)));
  const colWidths = new Array(maxCols).fill(12);

  rows.forEach((row) => {
    for (let c = 0; c < maxCols; c += 1) {
      const raw = row[c];
      const text = raw === null || raw === undefined ? '' : sanitizeXmlText(raw);
      const len = text.length;
      if (len + 4 > colWidths[c]) {
        colWidths[c] = Math.min(44, len + 4);
      }
    }
  });

  const colsXml = colWidths
    .map((width, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${width.toFixed(2)}" customWidth="1"/>`)
    .join('');

  const rowsXml = rows
    .map((row, rowIdx) => {
      const rowNumber = rowIdx + 1;
      const isHeader = rowIdx === 0;
      const isTotalRow = Boolean(sheet.highlightSecondRow && rowIdx === 1);
      const cellsXml = [];

      for (let colIdx = 0; colIdx < maxCols; colIdx += 1) {
        const ref = `${columnIndexToLetter(colIdx)}${rowNumber}`;
        const raw = row[colIdx];
        const cellTypeHint = Array.isArray(sheet.colTypes) ? sheet.colTypes[colIdx] : undefined;

        if (raw === null || raw === undefined || raw === '') {
          const emptyStyle = isHeader ? 1 : isTotalRow ? 2 : 0;
          cellsXml.push(`<c r="${ref}" s="${emptyStyle}"/>`);
          continue;
        }

        if (typeof raw === 'number' && Number.isFinite(raw)) {
          let styleId = isHeader ? 1 : isTotalRow ? 2 : 0;
          if (!isHeader && !isTotalRow) {
            if (cellTypeHint === 'currency') styleId = 4;
            else if (cellTypeHint === 'integer') styleId = 3;
          }
          cellsXml.push(`<c r="${ref}" s="${styleId}"><v>${raw}</v></c>`);
          continue;
        }

        const str = sanitizeXmlText(raw);
        const sIndex = sharedStrings.add(str);
        const styleId = isHeader ? 1 : isTotalRow ? 2 : 0;
        cellsXml.push(`<c r="${ref}" t="s" s="${styleId}"><v>${sIndex}</v></c>`);
      }

      return `<row r="${rowNumber}"${isHeader ? ' ht="20" customHeight="1"' : ''}>${cellsXml.join('')}</row>`;
    })
    .join('');

  const endRef = `${columnIndexToLetter(maxCols - 1)}${rows.length}`;
  const dimensionRef = `A1:${endRef}`;

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    `<dimension ref="${dimensionRef}"/>`,
    `<sheetViews><sheetView${sheetIndex === 0 ? ' tabSelected="1"' : ''} workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`,
    '<sheetFormatPr defaultRowHeight="15"/>',
    `<cols>${colsXml}</cols>`,
    `<sheetData>${rowsXml}</sheetData>`,
    '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>',
    '</worksheet>'
  ].join('');
}

function buildStylesXml() {
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<fonts count="3">',
    '<font><sz val="11"/><color rgb="FF111827"/><name val="Calibri"/><family val="2"/></font>',
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>',
    '<font><b/><sz val="11"/><color rgb="FF133C2B"/><name val="Calibri"/><family val="2"/></font>',
    '</fonts>',
    '<fills count="4">',
    '<fill><patternFill patternType="none"/></fill>',
    '<fill><patternFill patternType="gray125"/></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FF133C2B"/><bgColor indexed="64"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE8F3EE"/><bgColor indexed="64"/></patternFill></fill>',
    '</fills>',
    '<borders count="2">',
    '<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left/><right/><top style="thin"><color rgb="FFD1D5DB"/></top><bottom style="thin"><color rgb="FF9CA3AF"/></bottom><diagonal/></border>',
    '</borders>',
    '<cellStyleXfs count="1">',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>',
    '</cellStyleXfs>',
    '<cellXfs count="5">',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>',
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>',
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>',
    '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>',
    '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>',
    '</cellXfs>',
    '<cellStyles count="1">',
    '<cellStyle name="Normal" xfId="0" builtinId="0"/>',
    '</cellStyles>',
    '<dxfs count="0"/>',
    '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>',
    '</styleSheet>'
  ].join('');
}

function buildSharedStringsXml(sharedStrings) {
  const itemsXml = sharedStrings.list
    .map((text) => {
      const needsPreserve = /^\s|\s$|[\r\n]/.test(text);
      return `<si><t${needsPreserve ? ' xml:space="preserve"' : ''}>${escapeXml(text)}</t></si>`;
    })
    .join('');

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${sharedStrings.totalCount}" uniqueCount="${sharedStrings.list.length}">`,
    itemsXml,
    '</sst>'
  ].join('');
}

function buildCorePropsXml() {
  const nowIso = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    '<dc:creator>ThisaiGal Foundation Admin</dc:creator>',
    '<cp:lastModifiedBy>ThisaiGal Foundation Admin</cp:lastModifiedBy>',
    `<dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>`,
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>`,
    '</cp:coreProperties>'
  ].join('');
}

function buildAppPropsXml(sheets) {
  const sheetTitlesXml = sheets.map((s) => `<vt:lpstr>${escapeXml(s.name)}</vt:lpstr>`).join('');
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">',
    '<Application>Microsoft Excel</Application>',
    '<DocSecurity>0</DocSecurity>',
    '<ScaleCrop>false</ScaleCrop>',
    '<HeadingPairs>',
    '<vt:vector size="2" baseType="variant">',
    '<vt:variant><vt:lpstr>Worksheets</vt:lpstr></vt:variant>',
    `<vt:variant><vt:i4>${sheets.length}</vt:i4></vt:variant>`,
    '</vt:vector>',
    '</HeadingPairs>',
    '<TitlesOfParts>',
    `<vt:vector size="${sheets.length}" baseType="lpstr">${sheetTitlesXml}</vt:vector>`,
    '</TitlesOfParts>',
    '<Company>ThisaiGal Humanitarian Trust</Company>',
    '<LinksUpToDate>false</LinksUpToDate>',
    '<SharedDoc>false</SharedDoc>',
    '<HyperlinksChanged>false</HyperlinksChanged>',
    '<AppVersion>16.0300</AppVersion>',
    '</Properties>'
  ].join('');
}

function buildXlsxBytes(rawSheets) {
  const sheets = sanitizeSheetNames(Array.isArray(rawSheets) && rawSheets.length ? rawSheets : [{ name: 'Report', rows: [['No data']] }]);
  const map = new Map();
  const list = [];
  const sharedStrings = {
    list,
    totalCount: 0,
    add(str) {
      sharedStrings.totalCount += 1;
      if (map.has(str)) return map.get(str);
      const idx = list.length;
      list.push(str);
      map.set(str, idx);
      return idx;
    }
  };

  const sheetCount = sheets.length;
  const stylesRelId = `rId${sheetCount + 1}`;
  const stringsRelId = `rId${sheetCount + 2}`;

  const contentTypesXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>',
    ...sheets.map((_, idx) => `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`),
    '</Types>'
  ].join('');

  const rootRelsXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>',
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>',
    '</Relationships>'
  ].join('');

  const workbookXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    '<fileVersion appName="xl" lastEdited="7" lowestEdited="7" rupBuild="30625"/>',
    '<workbookPr defaultThemeVersion="166925"/>',
    '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="18000" windowHeight="10000"/></bookViews>',
    '<sheets>',
    ...sheets.map((sheet, idx) => `<sheet name="${escapeXml(sheet.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`),
    '</sheets>',
    '<calcPr calcId="191029"/>',
    '</workbook>'
  ].join('');

  const workbookRelsXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    ...sheets.map((_, idx) => `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`),
    `<Relationship Id="${stylesRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
    `<Relationship Id="${stringsRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>`,
    '</Relationships>'
  ].join('');

  const files = {
    '[Content_Types].xml': strToU8(contentTypesXml),
    '_rels/.rels': strToU8(rootRelsXml),
    'docProps/core.xml': strToU8(buildCorePropsXml()),
    'docProps/app.xml': strToU8(buildAppPropsXml(sheets)),
    'xl/workbook.xml': strToU8(workbookXml),
    'xl/_rels/workbook.xml.rels': strToU8(workbookRelsXml),
    'xl/styles.xml': strToU8(buildStylesXml())
  };

  sheets.forEach((sheet, idx) => {
    files[`xl/worksheets/sheet${idx + 1}.xml`] = strToU8(buildWorksheetXml(sheet, idx, sharedStrings));
  });

  files['xl/sharedStrings.xml'] = strToU8(buildSharedStringsXml(sharedStrings));

  return zipSync(files, { level: 6 });
}

function isVerifiedPayment(item) {
  const status = String(item?.donationStatus || item?.status || '').toUpperCase();
  const txStatus = String(item?.transactionStatus || '').toUpperCase();
  return status === 'SUCCESS' || txStatus === 'VERIFIED' || txStatus === 'SUCCESS';
}

function normalizePaymentRow(item) {
  const donationId = Number(item?.donationId ?? item?.id ?? 0);
  const amount = Number(item?.amount || 0);
  return [
    Number.isFinite(donationId) && donationId > 0 ? donationId : '',
    item?.donorUniqueId || item?.donor_unique_id || '',
    item?.donorName || item?.donor_name || '',
    item?.donorEmail || item?.donor_email || '',
    item?.donorPhone || item?.donor_phone || '',
    item?.anonymousPublic ? 'Anonymous Public' : 'Named Supporter',
    Number.isFinite(amount) ? amount : 0,
    item?.frequency || 'ONE_TIME',
    item?.donationStatus || item?.status || 'PENDING',
    item?.transactionStatus || (isVerifiedPayment(item) ? 'VERIFIED' : 'PENDING'),
    item?.purpose || item?.cause || 'General',
    item?.campaign || item?.campaignTitle || '',
    item?.programme || item?.programmeTitle || '',
    item?.transactionId || '',
    item?.gatewayOrderId || item?.orderId || '',
    item?.gatewayPaymentId || item?.paymentId || '',
    formatDateValue(item?.createdAt || item?.created_at),
    formatDateValue(item?.verifiedAt || item?.verified_at)
  ];
}

const PAYMENT_HEADERS = [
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

const PAYMENT_COL_TYPES = [
  'integer',
  'text',
  'text',
  'text',
  'text',
  'text',
  'currency',
  'text',
  'text',
  'text',
  'text',
  'text',
  'text',
  'text',
  'text',
  'text',
  'text',
  'text'
];

function buildPaymentSummaryRows(items) {
  const byCategory = new Map();
  let totalVerifiedCount = 0;
  let totalVerifiedAmount = 0;
  let totalPendingCount = 0;
  let totalPendingAmount = 0;

  items.forEach((item) => {
    const amount = Number(item?.amount || 0);
    const verified = isVerifiedPayment(item);
    const category = [item?.purpose, item?.campaign, item?.programme].filter(Boolean).join(' · ') || 'General';
    if (!byCategory.has(category)) {
      byCategory.set(category, { verifiedCount: 0, verifiedAmount: 0, pendingCount: 0, pendingAmount: 0 });
    }
    const bucket = byCategory.get(category);
    if (verified) {
      totalVerifiedCount += 1;
      totalVerifiedAmount += amount;
      bucket.verifiedCount += 1;
      bucket.verifiedAmount += amount;
    } else {
      totalPendingCount += 1;
      totalPendingAmount += amount;
      bucket.pendingCount += 1;
      bucket.pendingAmount += amount;
    }
  });

  const rows = [
    ['Category / Destination (Where)', 'Verified Count', 'Verified Amount (INR)', 'Pending Count', 'Pending Amount (INR)', 'Total Recorded (INR)'],
    ['ALL PAYMENTS TOTAL', totalVerifiedCount, totalVerifiedAmount, totalPendingCount, totalPendingAmount, totalVerifiedAmount + totalPendingAmount]
  ];

  Array.from(byCategory.entries())
    .sort((a, b) => (b[1].verifiedAmount + b[1].pendingAmount) - (a[1].verifiedAmount + a[1].pendingAmount))
    .forEach(([category, b]) => {
      rows.push([
        category,
        b.verifiedCount,
        b.verifiedAmount,
        b.pendingCount,
        b.pendingAmount,
        b.verifiedAmount + b.pendingAmount
      ]);
    });

  return rows;
}

function buildPaymentSheets(payments) {
  const items = Array.isArray(payments) ? payments : [];
  const verified = items.filter(isVerifiedPayment);
  const pending = items.filter((item) => !isVerifiedPayment(item));

  return [
    {
      name: 'Success Payments',
      colTypes: PAYMENT_COL_TYPES,
      rows: [PAYMENT_HEADERS, ...verified.map(normalizePaymentRow)]
    },
    {
      name: 'Pending Payments',
      colTypes: PAYMENT_COL_TYPES,
      rows: [PAYMENT_HEADERS, ...pending.map(normalizePaymentRow)]
    },
    {
      name: 'All Payments',
      colTypes: PAYMENT_COL_TYPES,
      rows: [PAYMENT_HEADERS, ...items.map(normalizePaymentRow)]
    },
    {
      name: 'Payment Summary',
      highlightSecondRow: true,
      colTypes: ['text', 'integer', 'currency', 'integer', 'currency', 'currency'],
      rows: buildPaymentSummaryRows(items)
    }
  ];
}

function buildSignupsSheet(signups) {
  const items = Array.isArray(signups) ? signups : [];
  return {
    name: 'Users & Staff',
    rows: [
      ['Unique / Member ID', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Signed Up At'],
      ...items.map((item) => [
        item?.memberId || item?.member_id || item?.userUniqueId || item?.uniqueId || item?.id || '',
        item?.fullName || item?.full_name || item?.name || '',
        item?.email || '',
        item?.phone || '',
        item?.role || '',
        item?.active === false ? 'Inactive' : (item?.status || 'Active'),
        formatDateValue(item?.signedUpAt || item?.createdAt || item?.created_at)
      ])
    ]
  };
}

function triggerXlsxDownload(bytes, fileName) {
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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
