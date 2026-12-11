// =============================================================================
// opportunity.spec.ts: Account → Opportunity end-to-end test (`logged-in`)
// -----------------------------------------------------------------------------
// Creates a new Account, then an Opportunity for it, and proves the two are
// linked. Steps: (1) Account via AccountPage, check its heading; (2) Opportunity
// via OpportunityPage: name, Account lookup, Close Date, Stage, Save; (3) check
// the Opportunity heading AND a link to our Account on the Opportunity page.
// Salesforce traps handled in OpportunityPage: the lookup only searches when keys
// are typed, its list has a "Show more results for…" option with the same text,
// and the Close Date must match the user's locale (month/day/year here).
// Both page objects come from fixtures; no `new` in the test.
// Leaves one Account and one Opportunity per run (clean-up via the REST API is
// next on the roadmap).
// =============================================================================

import { test, expect } from '../../fixtures/fixtures';
// Unique test-data names (utils/names.ts).
import { uniqueName } from '../../utils/names';

// Asks for two fixtures by name: Playwright builds both before the first line.
test('creates an Opportunity on a new Account', async ({ page, accountPage, opportunityPage }) => {
    // Unique names per test (a random part, safe in parallel runs).
    const accountName = uniqueName('PW Account');
    const oppName = uniqueName('PW Opp');

    // 1. Create the Account
    await accountPage.goto();
    await accountPage.createAccount(accountName);
    await expect(page.getByRole('heading', { name: accountName })).toBeVisible();

    // 2. Create the Opportunity for that Account
    await opportunityPage.goto();
    // Order matters: createOpportunity(name, accountName).
    await opportunityPage.createOpportunity(oppName, accountName);

    // 3. The checks: saved, and linked to our Account
    await expect(page.getByRole('heading', { name: oppName })).toBeVisible();
    // The end-to-end proof: the Opportunity page links to OUR Account, not just
    // any "PW Account …". exact: true so a longer name can't match. Checked by
    // breaking it on purpose: a wrong name fails with "element(s) not found".
    await expect(page.getByRole('link', { name: accountName, exact: true })).toBeVisible();
});
