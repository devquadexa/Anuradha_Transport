import { formatMinutes } from './reportCalc';

const COMPANY_NAME = 'ANURADHA TRANSPORT SERVICE';

const NUM_FORMATS = { int: '#,##0', km: '#,##0.00', money: '#,##0.00', pct: '0.0"%"' };

const thin = { style: 'thin', color: { argb: 'FF000000' } };
const borders = { top: thin, left: thin, bottom: thin, right: thin };
const TITLE_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } };
const HEAD_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } };
const TOTAL_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };

// Excel sheet names: max 31 chars, none of  \ / ? * [ ] :
const sheetName = (title, used) => {
  let name = title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
  let i = 2;
  while (used.has(name)) name = `${title.slice(0, 28)} ${i++}`;
  used.add(name);
  return name;
};

function cellValue(col, value) {
  if (value == null || value === '') return null;
  if (col.type === 'duration') return formatMinutes(value);
  if (col.type === 'status') return String(value).replace(/_/g, ' ');
  return value; // numbers stay numbers so they can be summed / charted in Excel
}

/**
 * Download one workbook for a report: a sheet per table, each with the company
 * title, report name, period and a bold totals row.
 *   report: { cards, tables } from reportCalc   meta: { title, periodLabel, modeLabel }
 */
export async function exportReportToExcel(report, { title, periodLabel, modeLabel }) {
  const [{ default: ExcelJS }, fileSaver] = await Promise.all([import('exceljs'), import('file-saver')]);
  // file-saver is CommonJS: the function is a named export or hangs off `default`.
  const saveAs = fileSaver.saveAs || fileSaver.default?.saveAs || fileSaver.default;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = COMPANY_NAME;
  workbook.created = new Date();
  const used = new Set();

  report.tables.forEach((table) => {
    const ws = workbook.addWorksheet(sheetName(table.title, used));
    const lastCol = table.columns.length;

    const banner = (rowNo, text, { size = 11, bold = true, fill, color } = {}) => {
      ws.mergeCells(rowNo, 1, rowNo, lastCol);
      const cell = ws.getCell(rowNo, 1);
      cell.value = text;
      cell.font = { bold, size, ...(color && { color: { argb: color } }) };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (fill) cell.fill = fill;
    };
    banner(1, COMPANY_NAME, { size: 16, fill: TITLE_FILL, color: 'FFFFFFFF' });
    ws.getRow(1).height = 26;
    banner(2, `${title} — ${modeLabel}`, { size: 13 });
    banner(3, `${table.title}  |  ${periodLabel}`, { bold: false });

    // Summary cards as a compact line above the table (first table only).
    let headRowNo = 5;
    if (table === report.tables[0] && report.cards?.length) {
      banner(4, report.cards.map((c) => `${c.label}: ${c.value}`).join('   •   '), { bold: false, size: 10 });
      headRowNo = 6;
    }

    const head = ws.getRow(headRowNo);
    table.columns.forEach((col, i) => {
      const cell = head.getCell(i + 1);
      cell.value = col.label;
      cell.font = { bold: true };
      cell.fill = HEAD_FILL;
      cell.border = borders;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    });
    head.height = 34;

    const writeRow = (rowNo, data, { total = false } = {}) => {
      const row = ws.getRow(rowNo);
      table.columns.forEach((col, i) => {
        const cell = row.getCell(i + 1);
        cell.value = cellValue(col, data[col.key]);
        cell.border = borders;
        if (NUM_FORMATS[col.type] && typeof cell.value === 'number') cell.numFmt = NUM_FORMATS[col.type];
        cell.alignment = { horizontal: col.type === 'text' || col.type === 'status' ? 'left' : 'center', vertical: 'middle' };
        if (total) {
          cell.font = { bold: true };
          cell.fill = TOTAL_FILL;
        }
      });
    };

    let rowNo = headRowNo + 1;
    table.rows.forEach((r) => writeRow(rowNo++, r));
    if (!table.rows.length) {
      ws.mergeCells(rowNo, 1, rowNo, lastCol);
      ws.getCell(rowNo, 1).value = 'No data for this period';
      ws.getCell(rowNo, 1).alignment = { horizontal: 'center' };
    } else if (table.totals) {
      writeRow(rowNo, table.totals, { total: true });
    }

    table.columns.forEach((col, i) => {
      const longest = Math.max(col.label.length * 0.6, ...table.rows.map((r) => String(r[col.key] ?? '').length));
      ws.getColumn(i + 1).width = Math.min(Math.max(longest + 4, 12), 46);
    });
    ws.views = [{ state: 'frozen', ySplit: headRowNo }];
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const safe = `${title}-${periodLabel}`.replace(/[^\w-]+/g, '_');
  saveAs(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${safe}.xlsx`);
}
