// =============================================================================
// login-page.spec.ts: tests for the Salesforce login screen (`logged-out` project)
// -----------------------------------------------------------------------------
// These tests never log in, so they don't need the key card and run in CI.
// They use the LoginPage page object: the test says WHAT, LoginPage knows HOW.
// Every test follows the same 3 parts: set up (open the page) → act → check.
// =============================================================================

// `test` declares a test, `expect` checks a result.
import { test, expect } from '@playwright/test';
// Our own page object. `../` = go up one folder (from tests/ to the project root).
import { LoginPage } from '../pages/LoginPage';

// `test('name', async ({ page }) => { ... })`: a test with a readable name.
// Playwright gives each test its own fresh browser tab (`page`).
test('Login Page Test', async ({ page }) => {
    // Build the page object for this test's tab.
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    // The browser tab's title contains "Salesforce" (a regex: /Salesforce/).
    await expect(page).toHaveTitle(/Salesforce/)
    // The key elements are on screen. `toBeVisible` keeps retrying for up to
    // 5 s (web-first assertion), so no sleeps are needed.
    await expect(loginPage.usernameBox).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();
});

test('Forgot password link opens the reset page', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    // Act: click the link (the click waits until the link is ready on its own).
    await loginPage.forgotPasswordLink.click();
    // Check 1: the address bar changed to the reset page.
    await expect(page).toHaveURL(/forgotpassword/);
    // Check 2: the reset page's heading is shown. This locator is only used
    // here, so it stays in the test instead of LoginPage.
    await expect(page.getByRole('heading', { name: 'Reset Your Password' })).toBeVisible();
});

test('Password screen appears after entering a username', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    // A made-up username (synthetic data; never a real account).
    // enterUsername types it and clicks Log In.
    await loginPage.enterUsername('demo.user@example.com');
    // Salesforce shows the password box on the SAME URL, so we check the box,
    // not the URL. Its accessible name comes from its label: "Password".
    await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
});

test('Remember me can be ticked', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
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
