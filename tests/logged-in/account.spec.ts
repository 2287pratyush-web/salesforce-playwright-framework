// =============================================================================
// account.spec.ts: Account tests (`logged-in` project)
// -----------------------------------------------------------------------------
// 1. `Accounts tab opens`: opens the Accounts list view and checks the URL.
// 2. `creates an Account`: creates an Account through the UI with a unique
//    name and checks the record page shows it. It lives in tests/logged-in/,
// so the `logged-in` project picks it up by folder: it runs after `setup` and
// starts with the saved session. Nothing had to be added to the config.
// History: when the config listed file names one by one, this new file was
// skipped silently (8 tests listed, not 9). The folder-based `testMatch` fixed it.
// How test 2 was made: first recorded with `npx playwright codegen`, then
// rewritten. The recording had three problems: a Salesforce auto-generated
// id (`[id="1086:0"]`) that changes between page loads (failed on one run,
// passed on the next: flaky), the same Account name on every run (duplicates
// in the org), and no assertion at all.
// Next: grows into the Account → Opportunity end-to-end test.
// =============================================================================

// Our own `test` (it knows our fixtures) and `expect`.
// `../../` = go up two folders (logged-in/ → tests/ → project root), then into
// fixtures/. One `../` too few gives "Cannot find module" and stops the whole run.
import { test, expect } from '../../fixtures/fixtures';

// `{ page }` = a fresh browser tab, already logged in by the project's key card.
test('Accounts tab opens', async ({ page }) => {
    // A path only: `baseURL` (from .env) puts the org address in front.
    // /lightning/o/Account/list = the Accounts list view.
    await page.goto('/lightning/o/Account/list');
    // Web-first assertion: keeps checking the URL for up to 5 s, so it waits
    // for Lightning's redirect instead of failing on the first look.
    // `/Account/` = a regex: the URL contains "Account" anywhere.
    await expect(page).toHaveURL(/Account/);
});

// Creates an Account through the UI and proves it was saved.
test('creates an Account', async ({ page }) => {
    // Unique name per run: `Date.now()` = milliseconds since 1970, different
    // every run, so runs never collide or pile up identical records.
    // Backticks + `${}` put the number inside the text (template literal).
    const accountName = `PW Account ${Date.now()}`;
    // Path only; `baseURL` from .env adds the org address (never hard-code it:
    // the repo is public and the same test must run against other orgs).
    await page.goto('/lightning/o/Account/list');
    // Role + name locators, not the recorded auto-generated id.
    await page.getByRole('button', { name: 'New' }).click();
    // No quotes around accountName: type what the variable holds.
    await page.getByRole('textbox', { name: 'Account Name' }).fill(accountName);
    // exact: true = only the button named exactly "Save", not "Save & New".
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    // The check: the record page's heading shows our name only if the save
    // worked. Web-first: keeps checking for up to 5 s while the page loads.
    await expect(page.getByRole('heading', { name: accountName })).toBeVisible();
});