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
// testAccount is the first fixture with real CLEANUP (lines after `use`): it
// creates an Account through the API before the test and deletes it after,
// even when the test fails (proven 12 Dec: test broken on purpose → red, and
// the Account count in the org stayed the same).
// leadName cleans up too, but by NAME: the test creates the Lead on the screen,
// so the fixture never gets its Id. It hands out the name before the test and
// deletes the Lead with that name after it.
//
// HOW IT'S LINKED
//   Imports:   the four page objects from pages/; createAccount, deleteAccount and
//              deleteLeadByName from utils/salesforceApi.ts; uniqueName from utils/names.ts.
//   Used by:   every test file that writes
//              `import { test, expect } from '../../fixtures/fixtures'`:
//                loginPage       → tests/logged-out/login-page.spec.ts
//                accountPage     → tests/logged-in/account.spec.ts, opportunity.spec.ts
//                opportunityPage → tests/logged-in/opportunity.spec.ts
//                testAccount     → tests/logged-in/api-data.spec.ts
//                (only `test`/`expect`; `request` is built in) → tests/logged-in/api-negative.spec.ts
//                leadPage, leadName → tests/logged-in/lead-create.spec.ts
//                (only `test`/`expect`) → tests/logged-in/seed.spec.ts
//   A test gets a fixture just by naming it: `async ({ page, accountPage }) =>`.
// =============================================================================

// Playwright's normal `test`, renamed to `base` (`as base`) so that the name
// `test` is free for our extended version below.
import { test as base } from '@playwright/test';
// Our page object for the login screen.
import { LoginPage } from '../pages/LoginPage';
// The record-page objects (one `../`: fixtures/ sits next to pages/).
import { AccountPage } from '../pages/AccountPage';         // for the accountPage fixture
import { OpportunityPage } from '../pages/OpportunityPage'; // for the opportunityPage fixture
import { LeadPage } from '../pages/LeadPage';               // for the leadPage fixture
// API helpers (create/delete an Account with one REST call each) and the
// unique-name helper, used by the testAccount and leadName fixtures below.
import { createAccount, deleteAccount, deleteLeadByName } from '../utils/salesforceApi'; // POST 201 / DELETE 204 / find by name + DELETE
import { uniqueName } from '../utils/names';                            // "PW API Account 3f9a2c1e"

// A TypeScript type: the list of our fixtures and what each one gives the test.
// Add a line here for every new fixture (e.g. homePage: HomePage).
type MyFixtures = {
    loginPage: LoginPage;             // a LoginPage, login screen already open
    accountPage: AccountPage;         // an AccountPage (not navigated)
    opportunityPage: OpportunityPage; // an OpportunityPage (not navigated)
    // testAccount gives the test an object with two values: the new record's
    // Id and its name. The test reads them with a dot: testAccount.id / .name
    testAccount: { id: string; name: string };
    leadPage: LeadPage;               // a LeadPage (not navigated)
    leadName: string;                 // a unique last name; its Lead is deleted afterwards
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
        // Open the login screen (LoginPage.goto).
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
        // Build it for this tab and hand it straight to the test (no clean-up).
        await use(new AccountPage(page));
    },

    // Same for Opportunities: builds an OpportunityPage (pages/OpportunityPage.ts)
    // for the test's tab and hands it over.
    opportunityPage: async ({ page }, use) => {
        // Build it for this tab and hand it straight to the test (no clean-up).
        await use(new OpportunityPage(page));
    },

    // How to build the `testAccount` fixture: an Account made through the API
    // before the test and deleted after it (a Precondition + Clean-up step).
    // `{ request }` = Playwright's built-in API client (no browser), handed to
    // the helpers in utils/salesforceApi.ts.
    // Order for a test that asks for `{ page, testAccount }`:
    //   1. a unique name is made, e.g. "PW API Account 3f9a2c1e"
    //   2. createAccount sends one POST → 201 → gives back the new Id
    //   3. `use({ id, name })` hands both to the test; the test runs
    //   4. pass OR fail, the line after `use` runs: deleteAccount sends one
    //      DELETE for that Id → 204. A delete written at the end of the TEST
    //      would be skipped when an earlier line failed; here it can't be.
    testAccount: async ({ request }, use) => {
        // Unique per test, so parallel tests never share a name (utils/names.ts).
        const name = uniqueName('PW API Account');
        // Create it through the API; keep the Id for the clean-up below.
        const id = await createAccount(request, name);

        // Hand { id, name } to the test and wait here until it finishes.
        await use({ id, name });

        // Clean-up: delete exactly the record this fixture created.
        await deleteAccount(request, id);
    },

    // Same for Leads: builds a LeadPage (pages/LeadPage.ts) for the test's tab.
    leadPage: async ({ page }, use) => {
        // Build it for this tab and hand it straight to the test (no clean-up).
        await use(new LeadPage(page));
    },

    // How to build the `leadName` fixture: a unique last name for a Lead the TEST
    // creates on the screen, plus the clean-up.
    // Order for a test that asks for `{ leadPage, leadName }`:
    //   1. a unique name is made, e.g. "PW Lead 3f9a2c1e"
    //   2. `use(name)` hands it to the test; the test creates the Lead
    //   3. pass OR fail, deleteLeadByName finds the Lead by that name and
    //      deletes it. If the test never reached Save, it finds nothing after
    //      10 seconds and that's fine.
    leadName: async ({ request }, use) => {
        // Unique per test, so clean-up can never delete another test's Lead.
        const name = uniqueName('PW Lead');
        // Hand it to the test and wait here until the test finishes.
        await use(name);
        // After the test, pass or fail: find the Lead by that name and delete it.
        await deleteLeadByName(request, name);
    },

});

// Re-export `expect`, so a test needs only one import line:
// import { test, expect } from '../../fixtures/fixtures';
export { expect } from '@playwright/test';
