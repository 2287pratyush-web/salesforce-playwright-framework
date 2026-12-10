import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

test('Login Page Test', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await expect(page).toHaveTitle(/Salesforce/)
    await expect(loginPage.usernameBox).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();
});

test('Forgot password link opens the reset page', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.forgotPasswordLink.click();
    await expect(page).toHaveURL(/forgotpassword/);
    await expect(page.getByRole('heading', { name: 'Reset Your Password' })).toBeVisible();
});

test('Password screen appears after entering a username', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.enterUsername('demo.user@example.com');
    await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
});

test('Remember me can be ticked', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    const rememberMeCheckbox = page.getByRole('checkbox', { name: 'Remember me' }); //Priority 1: checkbox by its role and name (what the user sees: stable across releases)
    await expect(rememberMeCheckbox).not.toBeChecked();
    await rememberMeCheckbox.check();
    await expect(rememberMeCheckbox).toBeChecked();
});

