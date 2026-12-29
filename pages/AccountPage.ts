// =============================================================================
// AccountPage: page object for Salesforce Accounts (Lightning)
// -----------------------------------------------------------------------------
// Holds where things are on the Accounts screens (locators) and what a test can
// do there (methods), so tests call `createAccount(name)` instead of repeating
// the clicks. If Salesforce renames a button, only this file changes.
// Locators are role + name (what a user sees), never Salesforce's generated ids:
// a recorded `[id="1086:0"]` failed on one run and passed on the next.
// Assertions are left to the tests.
//
// HOW IT'S LINKED
//   Built by:  the `accountPage` fixture in fixtures/fixtures.ts
//              (`new AccountPage(page)`), for any test that asks for it.
//   Used by:   tests/logged-in/account.spec.ts (both tests) and
//              tests/logged-in/opportunity.spec.ts (step 1: make the Account).
//   Uses:      `baseURL` from playwright.config.ts (filled from .env) in goto().
// =============================================================================

// `import type` = we only need these two names as TYPES (labels describing a
// value), not as code that runs.
//   Page    = a browser tab
//   Locator = a "finder" for one element; it searches the page again every time
//             it's used, so it never goes stale when Lightning redraws.
import type { Page, Locator } from '@playwright/test';

// `export` = other files may import this class (the fixtures file does).
// `class` = a blueprint; `new AccountPage(page)` builds one object from it.
export class AccountPage {
    // The object's properties: what every AccountPage holds.
    // `readonly` = set once in the constructor below, never changed after.
    // The browser tab this page object works in (the SAME tab as the test's
    // `page`, because the fixture passes that tab in).
    readonly page: Page;
    // The "New" button on the Accounts list view (opens the New Account form).
    readonly newButton: Locator;
    // The "Account Name" box on the New Account form.
    readonly nameBox: Locator;
    // The "Save" button on the New Account form.
    readonly saveButton: Locator;

    // Runs once, when the fixture writes `new AccountPage(page)`: stores the tab and
    // describes each element. Nothing is clicked or looked up yet.
    // `this` = "the object being built right now".
    constructor(page: Page) {
        // Keep the tab, so goto() below can use it as `this.page`.
        this.page = page;
        // getByRole(role, { name }) = find by what the element IS (a button, a
        // textbox) and the text a user sees on it. Used in createAccount().
        this.newButton = page.getByRole('button', { name: 'New' });
        // The textbox whose label reads "Account Name". Used in createAccount().
        this.nameBox = page.getByRole('textbox', { name: 'Account Name' });
        // exact: true = only "Save", not "Save & New" (name matching is
        // otherwise "contains", case-insensitive). Used in createAccount().
        this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    }

    // Opens the Accounts list view. A path (starts with `/`), so Playwright puts
    // `baseURL` (the org address from .env) in front of it.
    // `async` = this method waits for slow things, so callers must `await` it.
    // Called by: both tests in account.spec.ts, and opportunity.spec.ts step 1.
    async goto() {
        // Go to the Accounts list (path only; baseURL adds the org address).
        await this.page.goto('/lightning/o/Account/list');
    }

    // New → type the name → Save.
    // `name: string` = the test hands in a piece of text; inside this method it's
    // called `name`. The tests pass `accountName` (made by uniqueName()), so
    // `name` holds e.g. "PW Account 3f9a2c1e".
    // Call goto() first: the New button is on the list view.
    // Called by: account.spec.ts `creates an Account`, opportunity.spec.ts step 1.
    // After it, Salesforce shows the new Account's record page; the TEST checks it.
    async createAccount(name: string) {
        // Click "New": the New Account form opens (auto-waits until clickable).
        await this.newButton.click();
        // Type the name into Account Name. No quotes around `name`: type what
        // the variable holds, not the word "name".
        await this.nameBox.fill(name);
        // Click "Save": Salesforce saves and opens the record page.
        await this.saveButton.click();
    }
}