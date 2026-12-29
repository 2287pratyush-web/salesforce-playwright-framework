// =============================================================================
// account.spec.ts: Account tests (`logged-in` project)
// -----------------------------------------------------------------------------
// 1. `Accounts tab opens`: opens the Accounts list view and checks the URL.
// 2. `creates an Account`: creates an Account through the UI with a unique
//    name and checks the record page shows it. This is the one test that
//    creates an Account through the SCREEN on purpose (it tests the New → Save
//    form itself); tests that only need an Account get it through the API
//    (`testAccount` fixture). It still leaves its Account in the org.
// It lives in tests/logged-in/, so the `logged-in` project picks it up by
// folder: it runs after `setup` and starts with the saved session.
// History: when the config listed file names one by one, this new file was
// skipped silently (8 tests listed, not 9). The folder-based `testMatch` fixed it.
// How test 2 was made: first recorded with `npx playwright codegen`, then
// rewritten. The recording had three problems: a Salesforce auto-generated
// id (`[id="1086:0"]`) that changes between page loads (failed on one run,
// passed on the next: flaky), the same Account name on every run (duplicates
// in the org), and no assertion at all.
// The end-to-end version (Account → Opportunity) is opportunity.spec.ts.
//
// HOW IT'S LINKED (one run of `creates an Account`)
//   playwright.config.ts → `logged-in` project: loads the key card, sets baseURL
//   fixtures/fixtures.ts → builds `accountPage` (pages/AccountPage.ts)
//   utils/names.ts       → uniqueName() makes the Account's name
//   pages/AccountPage.ts → goto() + createAccount(name) do the clicks
//   this file            → the expect() decides pass or fail
// =============================================================================

// Our own `test` (it knows our fixtures) and `expect`.
// `../../` = go up two folders (logged-in/ → tests/ → project root), then into
// fixtures/. One `../` too few gives "Cannot find module" and stops the whole run.
import { test, expect } from '../../fixtures/fixtures';
// Unique test-data names (utils/names.ts).
import { uniqueName } from '../../utils/names';

// `{ page, accountPage }` = a fresh tab, already logged in by the project's key
// card, plus an AccountPage built for it by our fixture (fixtures/fixtures.ts).
test('Accounts tab opens', async ({ page, accountPage }) => {
    // The list-view path lives in the page object (one place).
    await accountPage.goto();
    // Web-first assertion: keeps checking the URL for up to 5 s, so it waits
    // for Lightning's redirect instead of failing on the first look.
    // `/Account/` = a regex: the URL contains "Account" anywhere.
    // `page` = the same tab accountPage works in (the fixture was given it).
    await expect(page).toHaveURL(/Account/);
});

// Creates an Account through the UI and proves it was saved.
test('creates an Account', async ({ page, accountPage }) => {
    // Unique name per test, e.g. "PW Account 3f9a2c1e": never collides, even
    // with tests running in parallel (Date.now() alone did; see utils/names.ts).
    // `const` = a named value that won't change during this test.
    const accountName = uniqueName('PW Account');
    // Opens the Accounts list (a path: `baseURL` adds the org address).
    await accountPage.goto();
    // One call = New → type the name → Save (see pages/AccountPage.ts).
    // opportunity.spec.ts step 1 uses the same method.
    await accountPage.createAccount(accountName);
    // The check stays in the test, not the page object: the page object does
    // things, the test decides what counts as a pass. The heading shows our
    // name only if the save worked; web-first, so it waits up to 5 s.
    // getByRole('heading', { name }) = the big title text on the record page;
    // name matching is "contains", so a heading like "Account PW Account 3f9a…"
    // still matches.
    await expect(page.getByRole('heading', { name: accountName })).toBeVisible();
});
