// =============================================================================
// lead-create.spec.ts: create a Lead with only the required fields
// -----------------------------------------------------------------------------
// The main path for Leads: if this breaks, nobody can add one on the screen.
// spec: specs/create-lead.md, scenario 1.4
// seed: tests/logged-in/seed.spec.ts
//
// How it was made: planned by the Playwright planner agent, written by the
// generator agent, then reviewed and changed by a person:
//   - clean-up by the Lead's NAME (the `leadName` fixture). The generated version
//     read the Id from the page address, so a test that failed right after Save
//     left its Lead in the org.
//   - locators moved into a page object (pages/LeadPage.ts).
//
// HOW IT'S LINKED
//   Run by:  the `logged-in` project in playwright.config.ts, after `setup`.
//   Uses:    the `leadPage` and `leadName` fixtures (fixtures/fixtures.ts).
//   Calls:   pages/LeadPage.ts for every step; the checks are here.
// =============================================================================

// Our own `test` and `expect` (from fixtures/), as in the seed file.
import { test, expect } from '../../fixtures/fixtures';

// `leadName` = a unique last name, e.g. "PW Lead 3f9a2c1e". The fixture deletes
// the Lead with that name after the test, pass or fail.
test('creates a Lead with only the required fields', async ({ page, leadPage, leadName }) => {
    // The same company each run is fine: only the last name has to be unique.
    const company = 'PW Test Company';

    // 1. Open the New Lead form from the Leads list.
    await leadPage.goto();
    // Click New.
    await leadPage.openNewForm();
    // The form is open.
    await expect(leadPage.formHeading).toBeVisible();
    // Salesforce fills in the status; the user doesn't have to.
    await expect(leadPage.statusBox).toContainText('Open - Not Contacted');

    // 2. Fill in Last Name and Company, and save.
    await leadPage.fillAndSave(leadName, company);

    // 3. The save worked: message, address, name and company.
    // The message goes away by itself, so it is checked first. 15 seconds gives
    // the save time to finish.
    await expect(page.getByText(`Lead "${leadName}" was created.`).first()).toBeVisible({ timeout: 15_000 });
    // The address of a saved record: /lightning/r/Lead/<Id>/view.
    await expect(page).toHaveURL(/\/lightning\/r\/Lead\/\w+\/view/);
    // The big title on the record page.
    await expect(page.getByRole('heading', { name: leadName, exact: true })).toBeVisible();
    // `records-highlights2` = the panel at the top of the record page.
    await expect(page.locator('records-highlights2').getByText(company, { exact: true })).toBeVisible();
});
