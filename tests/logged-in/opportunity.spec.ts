import { test, expect } from '../../fixtures/fixtures';
import { AccountPage } from '../../pages/AccountPage';

test('creates an Opportunity on a new Account', async ({ page }) => {
    const accountName = `PW Account ${Date.now()}`;
    const oppName = `PW Opp ${Date.now()}`;

    // 1. Create the Account (reuse the page object)
    const accountPage = new AccountPage(page);
    await accountPage.goto();
    await accountPage.createAccount(accountName);
    await expect(page.getByRole('heading', { name: accountName })).toBeVisible();

    // 2. Open the New Opportunity form
    await page.goto('/lightning/o/Opportunity/list');
    await page.getByRole('button', { name: 'New' }).click();

    // 3. Fill the form
    await page.getByRole('textbox', { name: 'Opportunity Name' }).fill(oppName);
    await page.getByRole('combobox', { name: 'Account Name' }).pressSequentially(accountName);
    await page.getByRole('option', { name: accountName, exact: true }).click();
    await page.getByRole('textbox', { name: 'Close Date' }).fill('12/31/2026');
    await page.getByRole('combobox', { name: 'Stage' }).click();
    await page.getByRole('option', { name: 'Prospecting' }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();

    // 4. The check: the Opportunity record page opened
    await expect(page.getByRole('heading', { name: oppName })).toBeVisible();
    await expect(page.getByRole('link', { name: accountName, exact: true })).toBeVisible();
});