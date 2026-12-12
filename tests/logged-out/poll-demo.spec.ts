// =============================================================================
// poll-demo.spec.ts: waiting for a value that ISN'T on the page
// -----------------------------------------------------------------------------
// Problem it shows: web-first assertions (`toBeVisible`, `toHaveText`) retry
// by themselves, but only for things ON THE PAGE (locators). Some results live
// elsewhere: an order's status read through an API, a batch job's status, a
// record created by a background flow. Read once, too early, and the test fails.
// The fake "API" here (no Salesforce): an order whose status changes from
// 'In Progress' to 'Completed' about 2 s after the test starts, like an order
// orchestration finishing its tasks.
//
// History (12 Dec 2026): `expect(await getOrderStatus()).toBe('Completed')`
// asked ONCE at ~0.01 s, got 'In Progress' and failed. Fix: `expect.poll`,
// which keeps asking (after 0.1, 0.25, 0.5, then every 1 s) until the answer
// matches or 5 s pass → passed in ~3 s. Like refreshing Setup → Bulk Data Load
// Jobs until the status says Completed.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match).
//   Uses:    only Playwright's `test` and `expect`; no page, no Salesforce.
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no Salesforce here).
import { test, expect } from '@playwright/test';

// The order reaches 'Completed' after the orchestration finishes.
test('order status reaches Completed', async () => {
  // When the "order" was submitted (now, in milliseconds).
  const submittedAt = Date.now();

  // Fake API call: returns the order's status. 'In Progress' for the first
  // 2 seconds after submitting, then 'Completed'. In a real test this would
  // be a REST call (like createAccount's request in utils/salesforceApi.ts).
  async function getOrderStatus() {
    // Less than 2000 ms since submit → still running.
    return Date.now() - submittedAt > 2000 ? 'Completed' : 'In Progress';
  }

  // Check: keep asking until the status is 'Completed' (or fail after 5 s).
  //   expect.poll(...)        = "ask again and again", not "check once"
  //   () => getOrderStatus()  = HOW to ask (a small function Playwright calls
  //                             each time), not one answer fetched in advance
  //   await at the front      = the test waits while the polling runs
  await expect.poll(() => getOrderStatus()).toBe('Completed');
});
