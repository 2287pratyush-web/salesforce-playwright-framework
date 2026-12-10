import type { Page, Locator } from '@playwright/test';

export class LoginPage {
    readonly page: Page;
    readonly usernameBox: Locator;
    readonly loginButton: Locator;
    readonly forgotPasswordLink: Locator;

    constructor(page: Page) {
        this.page = page;
        // 1. set this.usernameBox: the same locator your tests use for the Username box
        this.usernameBox = page.getByRole('textbox', { name: 'Username' });
        // 2. set this.loginButton: the same locator for the Log In button (pick ONE spelling)
        this.loginButton = page.getByRole('button', { name: 'Log In' });
        // 3. set this.forgotPasswordLink: the same locator for the "Forgot Your Password?" link
        this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot Your Password?' });
    }

    // 3. an action: open the login page
    async goto() {
        // go to the login URL, using this.page
        await this.page.goto('https://login.salesforce.com/?login=1');
    }
    async enterUsername(username: string) {
        await this.usernameBox.fill(username);
        await this.loginButton.click();
    }
}