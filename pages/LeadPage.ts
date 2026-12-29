// =============================================================================
// LeadPage.ts: page object for creating a Lead on the screen
// -----------------------------------------------------------------------------
// Problem it solves: the generator agent wrote every locator straight into the
// test. If Salesforce renames a box, each Lead test would need the same fix.
// Here each box and button is written once.
//
// What it holds: WHERE things are (locators) and HOW to create a Lead (steps).
// The checks stay in the test: the test decides what counts as a pass.
//
// HOW IT'S LINKED
//   Built by:  the `leadPage` fixture in fixtures/fixtures.ts.
//   Used by:   tests/logged-in/lead-create.spec.ts.
//   Calls:     Playwright's `page` only; `baseURL` (from .env) completes goto().
// =============================================================================

// `import type` = only used to describe values, so nothing is loaded at run time.
import type { Page, Locator } from '@playwright/test';

export class LeadPage {
    readonly page: Page;             // the test's browser tab
    readonly newButton: Locator;     // "New" on the Leads list
    readonly formHeading: Locator;   // the "New Lead" title of the form
    readonly statusBox: Locator;     // Lead Status (Salesforce fills it in)
    readonly lastNameBox: Locator;   // Last Name (required)
    readonly companyBox: Locator;    // Company (required)
    readonly saveButton: Locator;    // "Save", not "Save & New"

    // Runs once, when the fixture builds the object. A locator only describes how
    // to find something; the searching happens later, when it is used.
    constructor(page: Page) {
        this.page = page;
        // `exact: true` = the whole name must match ("New", not "New Lead").
        this.newButton = page.getByRole('button', { name: 'New', exact: true });
        this.formHeading = page.getByRole('heading', { name: 'New Lead' });
        this.statusBox = page.getByRole('combobox', { name: 'Lead Status' });
        this.lastNameBox = page.getByRole('textbox', { name: 'Last Name' });
        this.companyBox = page.getByRole('textbox', { name: 'Company' });
        this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    }

    // Opens the "All Open Leads" list view.
    // Called by: tests/logged-in/lead-create.spec.ts.
    async goto() {
        await this.page.goto('/lightning/o/Lead/list?filterName=AllOpenLeads');
    }

    // Clicks New and leaves the empty form open.
    // Called by: tests/logged-in/lead-create.spec.ts.
    async openNewForm() {
        await this.newButton.click();
    }

    // Fills the two boxes a user must fill, then saves. The form must be open.
    // Called by: tests/logged-in/lead-create.spec.ts.
    async fillAndSave(lastName: string, company: string) {
        await this.lastNameBox.fill(lastName);
        await this.companyBox.fill(company);
        await this.saveButton.click();
    }
}
