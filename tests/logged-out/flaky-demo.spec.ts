// =============================================================================
// flaky-demo.spec.ts: why we never use fixed waits (`logged-out` project)
// -----------------------------------------------------------------------------
// These tests don't open Salesforce. `page.setContent(...)` writes a tiny fake
// web page straight into the browser, which acts like a slow Lightning page:
// things appear after a RANDOM delay (0.3–0.9 s), like a spinner finishing.
// A test with a fixed sleep (e.g. wait 500 ms) would pass sometimes and fail
// sometimes: a flaky test. Playwright's auto-waiting makes these pass every time.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match);
//            runs in CI too.
//   Uses:    only Playwright's built-in `page`; no Salesforce, no page objects,
//            no fixtures (imports Playwright's own `test`).
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no Salesforce here).
import { test, expect } from '@playwright/test';

// Test 1: a heading that appears late, and a button that becomes clickable late.
// "(flaky)" in the name = the situation that makes fixed-wait tests flaky; this
// test itself passes every time. `{ page }` = a fresh tab (built in).
test('Heading appears after the spinner (flaky)', async ({ page }) => {
  // Fake page 1: shows "Loading...", then after a random 300–900 ms adds the
  // heading "Account saved".
  //   setTimeout(fn, ms) = "run fn after ms milliseconds"
  //   300 + Math.random() * 600 = a random number between 300 and 900
  // The backticks ` ` hold multi-line text (here: HTML). Everything inside
  // them, down to `);`, is ONE call: the HTML of the fake page.
  //   <p id="spinner"> = the "Loading..." text
  //   <script> = a timer that adds <h1>Account saved</h1> after the delay
  await page.setContent(`<p id="spinner">Loading...</p>
      <script>setTimeout(() => {
        document.body.insertAdjacentHTML('beforeend', '<h1>Account saved</h1>');
      }, 300 + Math.random() * 600);</script>`);
  // Web-first assertion: keeps looking for the heading for up to 5 s, so it
  // passes whenever the heading appears, however long the random delay is.
  await expect(page.getByRole('heading', { name: 'Account saved' })).toBeVisible();

  // Fake page 2: a Save button that starts disabled (greyed out) and becomes
  // clickable after a random delay. One call again: the <button> plus a
  // <script> timer that sets `disabled = false` after 300–900 ms.
  await page.setContent(`<button id="b" disabled>Save</button>
      <script>setTimeout(() => { document.getElementById('b').disabled = false; },
      300 + Math.random() * 600);</script>`);
  // Auto-wait: before clicking, Playwright waits until the button is visible,
  // stable and ENABLED. No sleep needed.
  await page.getByRole('button', { name: 'Save' }).click();
});

// Test 2: a success message that appears a little while after Save is clicked
// (like a Salesforce toast). `{ page }` = a fresh tab (built in).
test('Save shows the success message (solo)', async ({ page }) => {
  // Fake page: clicking Save adds an alert "Record saved" after 300–900 ms,
  // like a Salesforce toast message after saving a record.
  //   addEventListener('click', ...) = "when clicked, do this"
  //   role="alert" = how screen readers (and getByRole) know it's an alert
  // Everything down to `);` is ONE call: a <button> plus a <script> that, on
  // click, waits 300–900 ms and then adds the alert.
  await page.setContent(`<button id="b">Save</button>
    <script>document.getElementById('b').addEventListener('click', () => {
      setTimeout(() => { document.body.insertAdjacentHTML('beforeend', '<div role="alert">Record saved</div>'); },
      300 + Math.random() * 600);
    });</script>`);

  // Act: click Save.
  await page.getByRole('button', { name: 'Save' }).click();
  // Check: keeps retrying until the alert exists AND says exactly "Record saved".
  await expect(page.getByRole('alert')).toHaveText('Record saved');
});
