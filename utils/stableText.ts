import type { Locator } from '@playwright/test';

export async function getStableInnerText(
  locator: Locator,
  opts?: {
    timeoutMs?: number;
    stableMs?: number;
    pollMs?: number;
  },
): Promise<string> {
  const timeoutMs = opts?.timeoutMs ?? 10_000;
  const stableMs = opts?.stableMs ?? 500;
  const pollMs = opts?.pollMs ?? 100;

  const startedAt = Date.now();

  let last = await locator.innerText();
  let lastChangedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    await new Promise((r) => setTimeout(r, pollMs));
    const current = await locator.innerText();

    if (current !== last) {
      last = current;
      lastChangedAt = Date.now();
      continue;
    }

    if (Date.now() - lastChangedAt >= stableMs) return current;
  }

  return last;
}

