import * as path from 'path';
import xlsx from 'xlsx';

export type ExcelTestCase = {
  id: string;
  name: string;
  inputLengthType: string;
  input: string;
  expectedOutput: string;
  // Useful for grouping; not required by template
  kind: 'positive' | 'negative' | 'unknown';
};

function normalizeCell(value: unknown): string {
  if (value == null) return '';
  return String(value);
}

export function loadTestCasesFromExcel(params: {
  excelPath: string;
  sheetName: string;
}): ExcelTestCase[] {
  const workbook = xlsx.readFile(path.resolve(params.excelPath), {
    cellText: true,
    cellDates: true,
  });

  const ws = workbook.Sheets[params.sheetName];
  if (!ws) {
    throw new Error(
      `Sheet "${params.sheetName}" not found. Available: ${workbook.SheetNames.join(
        ', ',
      )}`,
    );
  }

  // We intentionally use fixed columns because the template has merged/blank header cells.
  // A: TC ID
  // B: Test case name
  // C: Input length type
  // D: input
  // E: Expected output
  const rows: unknown[][] = xlsx.utils.sheet_to_json(ws, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  const dataRows = rows.slice(1); // Skip header row
  const out: ExcelTestCase[] = [];

  for (const row of dataRows) {
    const id = normalizeCell(row?.[0]).trim();
    if (!id) continue;

    const name = normalizeCell(row?.[1]).trim();
    const inputLengthType = normalizeCell(row?.[2]).trim();
    const input = normalizeCell(row?.[3]);
    const expectedOutput = normalizeCell(row?.[4]);

    const kind: ExcelTestCase['kind'] = id.startsWith('Pos_')
      ? 'positive'
      : id.startsWith('Neg_')
        ? 'negative'
        : 'unknown';

    out.push({
      id,
      name,
      inputLengthType,
      input,
      expectedOutput,
      kind,
    });
  }

  return out;
}

