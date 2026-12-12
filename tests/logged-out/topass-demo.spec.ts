// =============================================================================
// topass-demo.spec.ts: repeating SEVERAL steps until they pass
// -----------------------------------------------------------------------------
// Problem it shows: some pages don't update by themselves. In Salesforce a
// status on a record page often changes only when you click Refresh (or reload).
// A web-first assertion keeps LOOKING, but it never clicks Refresh again, so
// it waits for a change that never comes.
// The fake page (no Salesforce): a status line and a Refresh button. Each click
// shows the current status: 'In Progress' for the first 2 s, then 'Completed'.
//
// History (12 Dec 2026): click once + `toBeVisible()` failed after 5 s: the
// assertion retried the LOOKING but never the click. Fix: `toPass` repeats the
// whole block (click + check) until it passes → passed in ~3 s (5/5 repeated).
// Slip on the way: the test's closing `});` was deleted with the old lines →
// "SyntaxError … Unexpected token" pointing at the end of the file, and
// "No tests found" (TypeScript couldn't read the file, so nothing ran).
// expect.poll vs toPass: poll repeats ONE question that returns a value
// (poll-demo.spec.ts); toPass repeats a BLOCK of actions and checks.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match).
//   Uses:    only Playwright's built-in `page`; no page objects, no fixtures.
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no Salesforce here).
import { test, expect } from '@playwright/test';

// The status shows Completed after the background work finishes.
test('status shows Completed after refreshing', async ({ page }) => {
  // Fake page: "Status: In Progress" and a Refresh button. Clicking Refresh
  // re-reads the status: 'In Progress' until 2 s after the page loaded, then
  // 'Completed'. Without a click the text never changes.
  // Everything inside the backticks, down to `);`, is ONE call: the HTML.
  await page.setContent(`<p id="s">Status: In Progress</p><button id="r">Refresh</button>
    <script>const loadedAt = Date.now();
      document.getElementById('r').addEventListener('click', () => {
        document.getElementById('s').textContent =
          'Status: ' + (Date.now() - loadedAt > 2000 ? 'Completed' : 'In Progress');
      });</script>`);

  // Act + check, repeated together until they pass:
  //   expect(async () => { ... })  = the block to repeat (click, then look)
  //   .toPass({ timeout: 10_000 }) = rerun the block whenever a line in it
  //                                  fails, for at most 10 s in total. Always
  //                                  set this: toPass has no limit by default.
  await expect(async () => {
    // Click Refresh: re-reads the status on the page.
    await page.getByRole('button', { name: 'Refresh' }).click();
    // Look for Completed, but give up after 0.5 s so the next round (a new
    // click) starts quickly instead of staring at an unchanged page for 5 s.
    await expect(page.getByText('Status: Completed')).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
});