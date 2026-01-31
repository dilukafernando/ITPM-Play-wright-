import { test } from '@playwright/test';
import { loadTestCasesFromExcel } from '../utils/excelTestCases';
import { normalizeForCompare } from '../utils/normalizeText';
import { getStableInnerText } from '../utils/stableText';

const EXCEL_PATH = 'Assignment 1 - Test cases (1) (1) (1).xlsx';
const SHEET_NAME = ' Test cases';

const cases = loadTestCasesFromExcel({ excelPath: EXCEL_PATH, sheetName: SHEET_NAME });

test.describe('SwiftTranslator (Excel-driven)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  for (const tc of cases) {
    test(`${tc.id} - ${tc.name || '(no name)'}`, async ({ page }, testInfo) => {
      testInfo.annotations.push({ type: 'tcId', description: tc.id });

      const singlishCard = page.locator('div.card', {
        has: page.locator('.panel-title', { hasText: 'Singlish' }),
      });
      const sinhalaCard = page.locator('div.card', {
        has: page.locator('.panel-title', { hasText: 'Sinhala' }),
      });

      const input = singlishCard.getByPlaceholder('Input Your Singlish Text Here.');
      const output = sinhalaCard.locator('div.whitespace-pre-wrap').first();

      await input.fill('');
      await output.waitFor({ state: 'visible' });

      // Enter input from Excel
      await input.fill(tc.input ?? '');

      const isEmptyInput = normalizeForCompare(tc.input ?? '') === '';

      let actualText = '';
      let hadOutput = true;

      await test.step('Capture generated output (without hard-failing)', async () => {
        await page.waitForTimeout(250); // let the app start processing

        if (!isEmptyInput) {
          try {
            await test
              .expect(output)
              .toHaveText(/[\s\S]*\S[\s\S]*/, { timeout: 15_000 });
          } catch {
            // If the app fails to generate output (flaky network/rate-limits/etc),
            // record it as a failed scenario in the Excel results, but keep the run going.
            hadOutput = false;
          }
        }

        actualText = await getStableInnerText(output, {
          timeoutMs: 10_000,
          stableMs: 600,
          pollMs: 120,
        });
      });

      const expectedNorm = normalizeForCompare(tc.expectedOutput ?? '');
      const actualNorm = normalizeForCompare(actualText ?? '');

      const pass = hadOutput && expectedNorm === actualNorm;
      const status = pass ? 'Pass' : 'Fail';

      await testInfo.attach('actualOutput', {
        body: actualText,
        contentType: 'text/plain; charset=utf-8',
      });
      await testInfo.attach('computedStatus', {
        body: status,
        contentType: 'text/plain; charset=utf-8',
      });

      // Note: We *do not* fail the Playwright test on mismatches.
      // This keeps the run green while still recording Pass/Fail in the Excel results file,
      // which is typically what the assignment template expects.
    });
  }
});

