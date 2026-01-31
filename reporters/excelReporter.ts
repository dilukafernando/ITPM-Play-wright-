import * as path from 'path';
import type {
  FullConfig,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';
import xlsx from 'xlsx';

type Options = {
  inputPath: string;
  sheetName: string;
  outputPath: string;
};

function normalizeCell(value: unknown): string {
  if (value == null) return '';
  return String(value);
}

function getAttachmentText(result: TestResult, name: string): string | undefined {
  const att = result.attachments?.find((a) => a.name === name);
  if (!att) return undefined;

  if (typeof att.body === 'string') return att.body;
  if (att.body instanceof Buffer) return att.body.toString('utf8');
  return undefined;
}

function getTcId(test: TestCase): string | undefined {
  // Prefer explicit annotation
  const anno = test.annotations?.find((a) => a.type === 'tcId');
  if (anno?.description) return anno.description.trim();

  // Fallback: parse from title like "Pos_Fun_0001 - ..."
  const m = /^(Pos|Neg)_[A-Za-z]+_\d{4}/.exec(test.title);
  return m?.[0];
}

class ExcelReporter implements Reporter {
  private opts: Options;
  private config!: FullConfig;
  private rootSuite!: Suite;
  private resultsByTcId = new Map<
    string,
    { actualOutput: string; status: string; title: string }
  >();

  constructor(options: Partial<Options> = {}) {
    this.opts = {
      inputPath: options.inputPath ?? 'Assignment 1 - Test cases (1) (1) (1).xlsx',
      sheetName: options.sheetName ?? ' Test cases',
      outputPath: options.outputPath ?? 'ExecutionResults.xlsx',
    };
  }

  onBegin(config: FullConfig, suite: Suite) {
    this.config = config;
    this.rootSuite = suite;
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const tcId = getTcId(test);
    if (!tcId) return;

    const actualOutput = getAttachmentText(result, 'actualOutput') ?? '';
    const status = getAttachmentText(result, 'computedStatus') ?? 'Fail';

    this.resultsByTcId.set(tcId, { actualOutput, status, title: test.title });
  }

  async onEnd() {
    const inputAbs = path.resolve(this.opts.inputPath);
    // Write results next to `playwright.config.ts` (project root).
    const configDir = path.dirname(this.config.configFile);
    const outputAbs = path.resolve(configDir, this.opts.outputPath);

    const workbook = xlsx.readFile(inputAbs, { cellText: true, cellDates: true });
    const ws = workbook.Sheets[this.opts.sheetName];
    if (!ws) {
      throw new Error(
        `Sheet "${this.opts.sheetName}" not found. Available: ${workbook.SheetNames.join(
          ', ',
        )}`,
      );
    }

    const range = xlsx.utils.decode_range(ws['!ref'] ?? 'A1:A1');

    // Template columns:
    // A: TC ID
    // F: Actual output
    // G: Status
    for (let r = range.s.r + 1; r <= range.e.r; r++) {
      const tcIdAddr = xlsx.utils.encode_cell({ r, c: 0 });
      const tcId = normalizeCell(ws[tcIdAddr]?.v).trim();
      if (!tcId) continue;

      const exec = this.resultsByTcId.get(tcId);
      if (!exec) continue;

      const actualAddr = xlsx.utils.encode_cell({ r, c: 5 }); // F
      const statusAddr = xlsx.utils.encode_cell({ r, c: 6 }); // G

      ws[actualAddr] = { t: 's', v: exec.actualOutput };
      ws[statusAddr] = { t: 's', v: exec.status };
    }

    xlsx.writeFile(workbook, outputAbs);
  }
}

export default ExcelReporter;

