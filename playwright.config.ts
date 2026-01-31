import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // Keep Excel-driven cases stable/reproducible (avoid parallel calls to the site).
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  retries: 0,
  reporter: [
    ['html', { open: 'never' }],
    [
      './reporters/excelReporter',
      {
        // Source test-case template you identified scenarios in
        inputPath: 'Assignment 1 - Test cases (1) (1) (1).xlsx',
        sheetName: ' Test cases',
        // Where to write updated execution results
        outputPath: `ExecutionResults_${new Date()
          .toISOString()
          .replace(/[:.]/g, '-')}.xlsx`,
      },
    ],
  ],
  use: {
    baseURL: 'https://www.swifttranslator.com/',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});

