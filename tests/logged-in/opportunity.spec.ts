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
// Still leaves one Account and one Opportunity per run: its Account is made
// through the UI here. The REST API helpers and the `testAccount` fixture
// (utils/salesforceApi.ts, fixtures/fixtures.ts) now exist; moving this test's
// Account onto them, plus an Opportunity delete, is on the roadmap.
//
// HOW IT'S LINKED (one run of this test, in order)
//   1. playwright.config.ts → `logged-in` project: runs after `setup`
//      (tests/auth.setup.ts), loads the key card, sets baseURL from .env.
//   2. fixtures/fixtures.ts → builds accountPage and opportunityPage for this tab.
//   3. utils/names.ts       → uniqueName() makes both names.
//   4. pages/AccountPage.ts → goto() + createAccount(accountName).
//   5. pages/OpportunityPage.ts → goto() + createOpportunity(oppName, accountName).
//   6. this file            → the two expect() lines decide pass or fail.
// =============================================================================

// Our `test` (knows the fixtures) and `expect`. `../../` = up out of logged-in/
// and tests/, then into fixtures/.
import { test, expect } from '../../fixtures/fixtures';
// Unique test-data names (utils/names.ts).
import { uniqueName } from '../../utils/names';

// Asks for two fixtures by name: Playwright builds both before the first line.
//   page            = the fresh, logged-in tab (built into Playwright)
//   accountPage     = AccountPage for that tab (our fixture)
//   opportunityPage = OpportunityPage for that tab (our fixture)
test('creates an Opportunity on a new Account', async ({ page, accountPage, opportunityPage }) => {
    // Unique names per test (a random part, safe in parallel runs).
    // The Account's name: typed in step 1, searched in the lookup in step 2,
    // and checked as the link on the Opportunity page.
    const accountName = uniqueName('PW Account');
    // The Opportunity's name: typed in step 2 and checked as its heading.
    const oppName = uniqueName('PW Opp');

    // 1. Create the Account
    // `test.step('name', async () => { ... })` groups the lines inside under one
    // business-named step, so the HTML report and the trace show "Create Account"
    // with its clicks folded underneath, instead of a flat list of 15 actions.
    // A failure is then reported as "failed in step: Create Account".
    // The `const` names above stay OUTSIDE the steps: both steps use accountName,
    // and a const declared inside one step's { } is invisible to the other.
    await test.step('Create Account', async () => {
        // Open the Accounts list (AccountPage.goto → '/lightning/o/Account/list').
        await accountPage.goto();
        // New → name → Save (AccountPage.createAccount).
        await accountPage.createAccount(accountName);
        // Wait until the Account's record page shows its name: proves it saved, and
        // that it exists before the lookup in step 2 searches for it.
        await expect(page.getByRole('heading', { name: accountName })).toBeVisible();
    });

    // 2. Create the Opportunity for that Account (a second business step, same pattern).
    await test.step('Create Opportunity for that Account', async () => {
        // Open the Opportunities list (OpportunityPage.goto).
        await opportunityPage.goto();
        // New → name → Account lookup → Close Date → Stage → Save
        // (OpportunityPage.createOpportunity).
        // Order matters: createOpportunity(name, accountName).
        await opportunityPage.createOpportunity(oppName, accountName);

        // 3. The checks: saved, and linked to our Account
        // The Opportunity's record page shows its name: it saved.
        await expect(page.getByRole('heading', { name: oppName })).toBeVisible();
        // The end-to-end proof: the Opportunity page links to OUR Account, not just
        // any "PW Account …". exact: true so a longer name can't match. Checked by
        // breaking it on purpose: a wrong name fails with "element(s) not found".
        await expect(page.getByRole('link', { name: accountName, exact: true })).toBeVisible();
    });
});
