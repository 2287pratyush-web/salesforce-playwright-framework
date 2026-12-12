// =============================================================================
// quarantine-demo.spec.ts: what to do with a test that fails for a known reason
// -----------------------------------------------------------------------------
// Problem it shows: a test fails because of a known defect that won't be fixed
// today. Deleting the test loses coverage; leaving it red makes every build
// red, so people stop trusting red. Quarantine = mark it, with the reason.
// The fake page (no Salesforce) has a "bug": Save shows an error instead of
// the success message.
//
// The two quarantine markers (each written in place of `test(`):
//   test.fixme(...)  NOT run, reported "skipped". Silent if the bug gets fixed.
//                    Use when the test can't run at all.
//   test.fail(...)   RUN, expected to fail. Green while the bug is there; turns
//                    RED ("Expected to fail, but passed") once it is fixed,
//                    which is the reminder to remove the marker.
//   (test.skip(...) behaves like fixme but means "doesn't apply here".)
//
// History (12 Dec 2026): plain test → red; `test.fixme` → 1 skipped;
// `test.fail` → 1 passed (the line shows ✘, the summary counts it as passed);
// bug "fixed" → 1 failed, "Expected to fail, but passed."; bug put back and
// the defect label added → 1 passed, label shown in the HTML report.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match);
//            runs in CI too.
//   Uses:    only Playwright's built-in `page`; no page objects, no fixtures.
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no Salesforce here).
import { test, expect } from '@playwright/test';

// Quarantined with `test.fail`: runs every time and is expected to fail until
// the (fictional) defect BUG-101 is fixed.
test.fail('Save shows the success message (known bug)', {
  // The defect label. `annotation` = a label shown on the test in the HTML
  // report: `type` says what kind ('issue' = a linked defect), `description`
  // says which one and why. Policy: no quarantine without one.
  annotation: { type: 'issue', description: 'BUG-101: Save shows a duplicate-value error' },
}, async ({ page }) => {
  // Fake page with the bug: clicking Save shows "Error: duplicate value"
  // instead of "Record saved". Everything down to `);` is ONE call: the HTML.
  await page.setContent(`<button id="b">Save</button>
    <script>document.getElementById('b').addEventListener('click', () => {
      document.body.insertAdjacentHTML('beforeend', '<div role="alert">Error: duplicate value</div>');
    });</script>`);

  // Act: click Save.
  await page.getByRole('button', { name: 'Save' }).click();
  // Check: the expected result from the requirement. Fails while BUG-101 is
  // open, which is exactly what `test.fail` expects.
  await expect(page.getByRole('alert')).toHaveText('Record saved');
});
