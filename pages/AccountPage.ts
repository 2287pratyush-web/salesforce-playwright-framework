// =============================================================================
// AccountPage: page object for Salesforce Accounts (Lightning)
// -----------------------------------------------------------------------------
// Holds where things are on the Accounts screens (locators) and what a test can
// do there (methods), so tests call `createAccount(name)` instead of repeating
// the clicks. If Salesforce renames a button, only this file changes.
// Locators are role + name (what a user sees), never Salesforce's generated ids:
// a recorded `[id="1086:0"]` failed on one run and passed on the next.
// Assertions are left to the tests.
// =============================================================================

import type { Page, Locator } from '@playwright/test';

export class AccountPage {
    // The browser tab this page object works in (handed in by the test).
    readonly page: Page;
    readonly newButton: Locator;
    readonly nameBox: Locator;
    readonly saveButton: Locator;

    // Runs once when a test writes `new AccountPage(page)`: stores the tab and
    // describes each element. Nothing is clicked or looked up yet.
    constructor(page: Page) {
        this.page = page;
        this.newButton = page.getByRole('button', { name: 'New' });
        this.nameBox = page.getByRole('textbox', { name: 'Account Name' });
        // exact: true = only "Save", not "Save & New".
        this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    }

    // Accounts list view. A path, so `baseURL` (from .env) adds the org address.
    async goto() {
        await this.page.goto('/lightning/o/Account/list');
    }

    // New → type the name → Save. `name` is whatever the test hands in
    // (a unique name per run). Call goto() first: New is on the list view.
    async createAccount(name: string) {
        await this.newButton.click();
        await this.nameBox.fill(name);
        await this.saveButton.click();
    }
}