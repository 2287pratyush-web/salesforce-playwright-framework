// =============================================================================
// fixtures.ts: our own Playwright fixtures
// -----------------------------------------------------------------------------
// A fixture is something Playwright PREPARES before a test, HANDS to the test by
// name, and CLEANS UP after it. `page` (a fresh browser tab) is a built-in one.
// Problem solved: every login test used to start with the same two lines
// (`new LoginPage(page)` + `goto()`). Now they live here once, and a test just
// asks for `loginPage` and starts already on the login screen.
// Order for a test that asks for `{ loginPage }`:
//   1. Playwright sees loginPage needs `page`, so it opens a fresh tab first
//   2. the two setup lines below run (build the page object, open the page)
//   3. `use(loginPage)` hands it to the test; the test body runs
//   4. the test ends; any lines after `use` would run here as cleanup
// Picture: the Preconditions line of a manual test case, but built fresh for
// EVERY test, and only for tests that ask for it by name.
// accountPage / opportunityPage only BUILD the page object; they don't open a
// page. A test can ask for both, and Playwright builds every requested fixture
// before the test's first line: two fixtures that each called goto() would leave
// the browser on whichever ran last. The test decides where to go and when.
//
// HOW IT'S LINKED
//   Imports:   the three page objects from pages/.
//   Used by:   every test file that writes
//              `import { test, expect } from '../../fixtures/fixtures'`:
//                loginPage       → tests/logged-out/login-page.spec.ts
//                accountPage     → tests/logged-in/account.spec.ts, opportunity.spec.ts
//                opportunityPage → tests/logged-in/opportunity.spec.ts
//   A test gets a fixture just by naming it: `async ({ page, accountPage }) =>`.
// =============================================================================

// Playwright's normal `test`, renamed to `base` (`as base`) so that the name
// `test` is free for our extended version below.
import { test as base } from '@playwright/test';
// Our page object for the login screen.
import { LoginPage } from '../pages/LoginPage';
// The record-page objects (one `../`: fixtures/ sits next to pages/).
import { AccountPage } from '../pages/AccountPage';
import { OpportunityPage } from '../pages/OpportunityPage';

// A TypeScript type: the list of our fixtures and what each one gives the test.
// Add a line here for every new fixture (e.g. homePage: HomePage).
type MyFixtures = {
    loginPage: LoginPage;
    accountPage: AccountPage;
    opportunityPage: OpportunityPage;
};

// `base.extend<MyFixtures>({...})` = "take Playwright's normal test and add our
// fixtures to it". `export` so test files can import this `test` instead.
export const test = base.extend<MyFixtures>({

    // How to build the `loginPage` fixture.
    // `{ page }` = this fixture itself asks for the built-in tab, so the test
    // and loginPage share the SAME tab.
    // `use` = the function that hands the finished fixture to the test.
    loginPage: async ({ page }, use) => {
        // Set up: build the page object for this tab, then open the login screen.
        const loginPage = new LoginPage(page);
        await loginPage.goto();

        // Hand it to the test and wait here until the test finishes.
        // Forgetting `await use(...)` makes the test hang until it times out.
        // No cleanup needed yet, so nothing comes after this line.
        await use(loginPage);
    },

    // How to build the `accountPage` fixture.
    // `{ page }` = it asks for the test's tab, so AccountPage works in that tab.
    // `new AccountPage(page)` runs AccountPage's constructor (pages/AccountPage.ts),
    // and `use(...)` hands the finished object to the test.
    // No goto(): see the header (the test opens the page itself).
    accountPage: async ({ page }, use) => {
        await use(new AccountPage(page));
    },

    // Same for Opportunities: builds an OpportunityPage (pages/OpportunityPage.ts)
    // for the test's tab and hands it over.
    opportunityPage: async ({ page }, use) => {
        await use(new OpportunityPage(page));
    },

});

// Re-export `expect`, so a test needs only one import line:
// import { test, expect } from '../fixtures/fixtures';
export { expect } from '@playwright/test';
