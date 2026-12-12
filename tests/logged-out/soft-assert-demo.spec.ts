// =============================================================================
// soft-assert-demo.spec.ts: checking several fields on one record
// -----------------------------------------------------------------------------
// Problem it shows: a record page with three fields to verify, two of them
// wrong. A normal `expect` stops the test at the FIRST wrong field, so the
// report hides the second one.
// The fake page (no Salesforce) is a mini Account record: Name, Phone and
// Industry boxes. Phone and Industry hold the wrong values on purpose.
//
// What it proved (12 Dec 2026): with a normal `expect`, 1 error (Phone) and
// the test stopped there. With `expect.soft` on all three checks, 2 errors
// (Phone AND Industry) and the test still FAILED: soft = keep checking, still
// fail. Use soft only for checks that don't depend on each other.
// Because it fails on purpose and CI runs this folder, it is quarantined with
// `test.fail` + a label (see quarantine-demo.spec.ts), so the build stays green.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match).
//   Uses:    only Playwright's built-in `page`; no page objects, no fixtures.
// =============================================================================

// Playwright's own `test` and `expect` (no fixtures needed: no Salesforce here).
import { test, expect } from '@playwright/test';

// One test, three field checks on the same record. `test.fail` = expected to
// fail (the soft failures below), so the run counts it as passed.
test.fail('Account record shows the right field values', {
  // The label shown in the HTML report: why this test is expected to fail.
  annotation: { type: 'issue', description: 'Demo: Phone and Industry wrong on purpose' },
}, async ({ page }) => {
    // Fake record page: three labelled boxes. Expected values come from the
    // "requirement" in the checks below; Phone and Industry are wrong here.
    await page.setContent(`
    <label for="n">Account Name</label><input id="n" value="Acme Fibre">
    <label for="p">Phone</label><input id="p" value="0000">
    <label for="i">Industry</label><input id="i" value="Retail">`);

    // `expect.soft` = if the check fails, note it and carry on to the next line;
    // the test is still marked failed at the end, with every failure listed.
    // Check 1: right.
    await expect.soft(page.getByLabel('Account Name')).toHaveValue('Acme Fibre');
    // Check 2: wrong on the page ("0000").
    await expect.soft(page.getByLabel('Phone')).toHaveValue('01632 960000');
    // Check 3: wrong on the page ("Retail").
    await expect.soft(page.getByLabel('Industry')).toHaveValue('Telecommunications');
  });