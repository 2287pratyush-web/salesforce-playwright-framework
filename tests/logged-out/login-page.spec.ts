// =============================================================================
// login-page.spec.ts: tests for the Salesforce login screen (`logged-out` project)
// -----------------------------------------------------------------------------
// These tests never log in, so they don't need the key card and run in CI.
// They use the LoginPage page object: the test says WHAT, LoginPage knows HOW.
// Set up is done by the `loginPage` fixture (fixtures/fixtures.ts): each test
// starts already on the login screen, so it only does: act → check.
//
// HOW IT'S LINKED
//   Run by:  the `logged-out` project in playwright.config.ts (folder match);
//            this is what CI runs (.github/workflows/playwright.yml).
//   Uses:    the `loginPage` fixture (fixtures/fixtures.ts), which builds
//            LoginPage (pages/LoginPage.ts) and opens the login screen.
//   Calls:   loginPage.usernameBox / loginButton / forgotPasswordLink and
//            loginPage.enterUsername(); plus `page` for title, URL and checks.
// =============================================================================

// `test` declares a test, `expect` checks a result. Both come from OUR fixtures
// file (not '@playwright/test'), because only our `test` knows `loginPage`.
import { test, expect } from '../../fixtures/fixtures';

// `test('name', async ({ page, loginPage }) => { ... })`: a test with a readable name.
// The curly brackets list the fixtures this test asks for, by name:
//   page      = the fresh browser tab (built into Playwright)
//   loginPage = our fixture: LoginPage built for that SAME tab, login screen open
// Tests still need `page` to check the tab itself (title, URL) or to find
// elements that aren't in LoginPage.
test('Login Page Test', async ({ page, loginPage }) => {
    // The browser tab's title contains "Salesforce" (a regex: /Salesforce/).
    await expect(page).toHaveTitle(/Salesforce/);
    // The key elements are on screen. `toBeVisible` keeps retrying for up to
    // 5 s (web-first assertion), so no sleeps are needed.
    // The Username box (locator kept in LoginPage.usernameBox).
    await expect(loginPage.usernameBox).toBeVisible();
    // The Log In button (LoginPage.loginButton).
    await expect(loginPage.loginButton).toBeVisible();
});

// Journey: the "Forgot Your Password?" link takes you to the reset page.
test('Forgot password link opens the reset page', async ({ page, loginPage }) => {
    // Act: click the link (the click waits until the link is ready on its own).
    await loginPage.forgotPasswordLink.click();
    // Check 1: the address bar changed to the reset page.
    await expect(page).toHaveURL(/forgotpassword/);
    // Check 2: the reset page's heading is shown. This locator is only used
    // here, so it stays in the test instead of LoginPage.
    await expect(page.getByRole('heading', { name: 'Reset Your Password WRONG' })).toBeVisible();
});

// Two-step login: after a username, Salesforce asks for the password.
test('Password screen appears after entering a username', async ({ page, loginPage }) => {
    // A made-up username (synthetic data; never a real account).
    // enterUsername types it and clicks Log In.
    await loginPage.enterUsername('demo.user@example.com');
    // Salesforce shows the password box on the SAME URL, so we check the box,
    // not the URL. Its accessible name comes from its label: "Password".
    await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
});

// The "Remember me" checkbox starts unticked and can be ticked.
// (`loginPage` is asked for only so the login screen is already open.)
test('Remember me can be ticked', async ({ page, loginPage }) => {
    // Store the locator in a variable (`const`) so we can use it three times.
    // Found by role + name (what the user sees): stable across Salesforce releases.
    const rememberMeCheckbox = page.getByRole('checkbox', { name: 'Remember me' });
    // Before: not ticked.
    await expect(rememberMeCheckbox).not.toBeChecked();
    // Act: tick it.
    await rememberMeCheckbox.check();
    // After: ticked.
    await expect(rememberMeCheckbox).toBeChecked();
});
