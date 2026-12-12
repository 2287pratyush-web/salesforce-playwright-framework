// =============================================================================
// retry-demo.spec.ts: a flaky test, found with retries and fixed at the cause
// -----------------------------------------------------------------------------
// Problem it shows: a test that passes on some runs and fails on others with
// no code change. A fake page (no Salesforce) shows a heading after a RANDOM
// delay of 0–2 s, like a slow Lightning component.
//
// History (12 Dec 2026):
//   1. The check waited only 1 s (`toBeVisible({ timeout: 1000 })`), so about
//      half the runs failed. With `--retries=2`, 6 copies ended "5 flaky,
//      1 passed": a GREEN run that hid the problem. `--fail-on-flaky-tests`
//      turned the same situation red (exit code 1).
//   2. Fix at the cause: the check now uses the default 5 s wait, which is
//      longer than the slowest delay (2 s). Retries were not the fix.
//   3. Slip on the way: `.toBeVisible` without `()` names the check but never
//      runs it, so every test passed in a few ms: a false green. Spotted from
//      the timings. A real wait shows up as times of up to ~2 s.
//   Proof: `--repeat-each=20 --retries=0` → 20 passed, times up to ~2 s.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match);
//            runs in CI too.
//   Uses:    only Playwright's built-in `page`; no page objects, no fixtures.
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no Salesforce here).
import { test, expect } from '@playwright/test';

// The formerly flaky test. `{ page }` = a fresh tab (built in).
test('heading shows once it appears (flaky test, fixed)', async ({ page }) => {
  // Fake page: shows "Loading...", then adds the heading "Account saved"
  // after a random 0–2000 ms (Math.random() * 2000 = a random number 0–2000).
  // Everything inside the backticks, down to `);`, is ONE call: the HTML.
  await page.setContent(`<p>Loading...</p>
      <script>setTimeout(() => {
        document.body.insertAdjacentHTML('beforeend', '<h1>Account saved</h1>');
      }, Math.random() * 2000);</script>`);

  // Check: a web-first assertion, retried for up to the default 5 s, so it
  // passes whenever the heading appears within 0–2 s. The `()` at the end
  // matters: it RUNS the check. Without it the line does nothing.
  await expect(page.getByRole('heading', { name: 'Account saved' })).toBeVisible();
});
