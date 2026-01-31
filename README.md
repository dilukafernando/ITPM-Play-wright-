# Playwright automation (SwiftTranslator)

This project runs your Excel test cases against `https://www.swifttranslator.com/` and writes **Actual output** + **Status** back into a new results Excel file.

## Setup

```bash
npm install
npx playwright install
```

## Run tests (and generate updated Excel)

```bash
npm test
```

## Outputs

- Playwright HTML report: `playwright-report/`
- Updated Excel file: `ExecutionResults_<timestamp>.xlsx` (in the project root)

