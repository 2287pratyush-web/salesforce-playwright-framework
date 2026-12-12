// =============================================================================
// quarantine-demo.spec.ts: what to do with a test that fails for a known reason
// -----------------------------------------------------------------------------
// Problem it shows: a test fails because of a known defect that won't be fixed
// today. Deleting the test loses coverage; leaving it red makes every build
// red, so people stop trusting red. Quarantine = mark it, with the reason.
// The fake page (no Salesforce) has a "bug": Save shows an error instead of
// the success message.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match).
//   Uses:    only Playwright's built-in `page`; no page objects, no fixtures.
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no Salesforce here).
import { test, expect } from '@playwright/test';

// A test that fails every time, because of the fake page's known bug.
test.fail('Save shows the success message (known bug)', {
  annotation: { type: 'issue', description: 'BUG-101: Save shows a duplicate-value error' },
}, async ({ page }) => {
  await page.setContent(`<button id="b">Save</button>
    <script>document.getElementById('b').addEventListener('click', () => {
      document.body.insertAdjacentHTML('beforeend', '<div role="alert">Error: duplicate value</div>');
    });</script>`);

  // Act: click Save.
  await page.getByRole('button', { name: 'Save' }).click();
  // Check: the expected result from the requirement.
  await expect(page.getByRole('alert')).toHaveText('Record saved');
});
