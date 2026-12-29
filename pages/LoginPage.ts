// =============================================================================
// LoginPage.ts: the page object for Salesforce's login screen
// -----------------------------------------------------------------------------
// A page object = one class per screen. It knows HOW to find things on that
// screen (locators) and HOW to do things there (actions). Tests only say WHAT
// they want: `loginPage.goto()`, `loginPage.enterUsername(...)`.
// Why: if Salesforce renames a button, you fix ONE line here, not every test.
// Rule: no `expect` (checks) in here. The page object does; the test checks.
// Picture: a phone contact. You tap "Mum", not type the number every time.
//
// HOW IT'S LINKED
//   Built by:  the `loginPage` fixture in fixtures/fixtures.ts, which also calls
//              goto() so tests start on the login screen.
//   Used by:   tests/logged-out/login-page.spec.ts (all 4 tests).
//   Not used by the login STEP (tests/auth.setup.ts): that logs in with a link
//   from the Salesforce CLI instead of typing a password.
// =============================================================================

// `import type`: we only need these names as TYPES (labels that describe a
// value), not as code that runs.
//   Page    = a browser tab
//   Locator = a "finder" for an element; it searches again each time it's used
import type { Page, Locator } from '@playwright/test';

// `export` = other files may import this class (the tests do).
// `class` = a blueprint; `new LoginPage(page)` builds one object from it.
export class LoginPage {
    // The object's properties: what every LoginPage holds.
    // `readonly` = set once in the constructor, never changed after.
    readonly page: Page;               // the test's browser tab (used by goto and the actions)
    readonly usernameBox: Locator;     // the Username box (enterUsername; login-page.spec.ts test 1)
    readonly loginButton: Locator;     // the Log In button (enterUsername; test 1)
    readonly forgotPasswordLink: Locator; // the "Forgot Your Password?" link (test 2)

    // The constructor runs once, when the fixture writes `new LoginPage(page)`.
    // It receives the test's browser tab and stores the locators.
    // `this` = "the object being built right now".
    constructor(page: Page) {
        // Keep the tab, so goto() and the actions can use it.
        this.page = page;
        // The Username box. getByRole = find by what the element IS (a textbox)
        // and its visible label ('Username'), the way a user or screen reader
        // sees it. More stable on Salesforce than XPath, which breaks when the
        // page structure or auto-generated ids change.
        this.usernameBox = page.getByRole('textbox', { name: 'Username' });
        // The Log In button.
        this.loginButton = page.getByRole('button', { name: 'Log In' });
        // The "Forgot Your Password?" link.
        this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot Your Password?' });
    }

    // Action: open the login page.
    // `async` = this method waits for slow things, so callers must `await` it.
    // Called by: the `loginPage` fixture, before each login-page test starts.
    async goto() {
        // A FULL address on purpose: the login page is a different site from the
        // org, so `baseURL` must not be added.
        // `?login=1` forces the plain login form (no remembered-user shortcut).
        await this.page.goto('https://login.salesforce.com/?login=1');
    }

    // Action that takes a value: `username` is whatever the test passes in.
    // `username: string` = this parameter must be text.
    // Note: fill(username) types the VALUE passed in; fill('username') would
    // type the word "username".
    // Called by: login-page.spec.ts `Password screen appears after entering a username`.
    async enterUsername(username: string) {
        await this.usernameBox.fill(username);   // type into the Username box
        await this.loginButton.click();          // then press Log In
    }
}
