// =============================================================================
// serial-demo.spec.ts: tests that must run in order (serial mode)
// -----------------------------------------------------------------------------
// Problem it shows: by default every test is independent, and workers run them
// side by side (`fullyParallel: true` in playwright.config.ts). A few journeys
// really are ordered: e.g. an order is created, then checked. Serial mode makes
// a group of tests run in order, in ONE worker, and if one test fails the
// rest of the group are NOT run (reported "did not run"), like a manual test
// case marked Blocked because its precondition case failed.
//
// Run order inside the group:
//   1. 'step 1: create the order' runs.
//   2. Only if step 1 passed: 'step 2: check the order' runs.
//      If step 1 failed: step 2 is reported "did not run".
//
// Try it: change `toBe(2)` in step 1 to `toBe(3)` and run
//   npx playwright test tests/logged-out/serial-demo.spec.ts --reporter=list
// → "1 failed", "1 did not run". Put it back to `toBe(2)` (CI must stay green).
//
// Why use it rarely: one red step hides every step after it, the group can't
// be shared out between workers, and with retries the whole group re-runs
// from step 1. Usually better: each test creates its own starting data
// through the API (see utils/salesforceApi.ts) and stays independent.
//
// History (14 Dec 2026): run with step 1 broken on purpose → 1 failed,
// 1 did not run. Kept passing here so CI stays green.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match);
//            runs in CI too.
//   Uses:    only Playwright's built-in `test` and `expect`; no page, no
//            page objects, no fixtures, no Salesforce.
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no browser page).
import { test, expect } from '@playwright/test';

// `test.describe(name, body)` = a GROUP of tests inside this file. The
// serial setting below applies only to the tests inside this group.
test.describe('order journey, in order', () => {
  // `configure({ mode: 'serial' })` = run this group's tests in order, in one
  // worker, and stop the group at the first failure. Other modes:
  // 'parallel' (side by side) and 'default' (follow the config).
  test.describe.configure({ mode: 'serial' });

  // Step 1: stands in for "create the order". Passes (1 + 1 is 2).
  // Change 2 to 3 to see step 2 reported as "did not run".
  test('step 1: create the order', async () => {
    expect(1 + 1).toBe(2);
  });

  // Step 2: stands in for "check the order". Runs only if step 1 passed.
  test('step 2: check the order', async () => {
    expect(true).toBe(true);
  });
});
