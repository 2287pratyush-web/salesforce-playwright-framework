// =============================================================================
// api-data.spec.ts: test data through the API (`logged-in` project)
// -----------------------------------------------------------------------------
// `Account created through the API shows on its record page`: the Account is
// a PRECONDITION, so it is made through the REST API by the `testAccount`
// fixture (one request, well under a second), not by clicking New → Save.
// The test only checks what it is about: the record page shows that Account.
// Pattern: set up through the API, check through the screen.
// Clean-up: the fixture deletes the Account after the test, pass or fail, so
// the org doesn't fill up (it held 53 leftover Accounts before this).
// What it does NOT prove: that creating an Account through the screen works.
// That stays in account.spec.ts (`creates an Account`).
//
// HOW IT'S LINKED (one run)
//   playwright.config.ts   → `logged-in` project: loads the key card, sets baseURL
//   fixtures/fixtures.ts   → `testAccount`: createAccount before, deleteAccount after
//   utils/salesforceApi.ts → the two REST calls (POST 201, DELETE 204) and the
//                            CLI token/address lookup (getSession)
//   this file              → opens the record page and the expect() decides
// =============================================================================

// Our own `test` (it knows the testAccount fixture) and `expect`.
import { test, expect } from '../../fixtures/fixtures';

// `{ page, testAccount }` = a logged-in tab, plus an Account the fixture has
// already created through the API. testAccount = { id, name }; read with a dot.
test('Account created through the API shows on its record page', async ({ page, testAccount }) => {
    // Open that record's page directly. Lightning record address:
    // /lightning/r/<Object>/<Id>/view (a path: baseURL adds the org address).
    // Backticks + ${} put the Id into the text.
    await page.goto(`/lightning/r/Account/${testAccount.id}/view`);

    // The heading shows the name only if the record exists and the page loaded.
    // Web-first: keeps checking for up to 5 s. Broken on purpose once (12 Dec,
    // 'Wrong Name') → red with "element(s) not found", and the fixture still
    // deleted the Account.
    await expect(page.getByRole('heading', { name: testAccount.name })).toBeVisible();
});
