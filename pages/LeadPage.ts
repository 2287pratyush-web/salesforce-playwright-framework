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

// `export` = other files may import it (the fixtures file does).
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
        // Keep the tab, so goto() can use it as `this.page`.
        this.page = page;
        // `exact: true` = the whole name must match ("New", not "New Lead").
        this.newButton = page.getByRole('button', { name: 'New', exact: true });
        // The form's title: when it shows, the form is open.
        this.formHeading = page.getByRole('heading', { name: 'New Lead' });
        // `combobox` = a picklist.
        this.statusBox = page.getByRole('combobox', { name: 'Lead Status' });
        // `textbox` = a normal text box, found by its label.
        this.lastNameBox = page.getByRole('textbox', { name: 'Last Name' });
        // The second required box.
        this.companyBox = page.getByRole('textbox', { name: 'Company' });
        // `exact: true`, or "Save & New" would match as well.
        this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    }

    // Opens the "All Open Leads" list view.
    // Called by: tests/logged-in/lead-create.spec.ts.
    async goto() {
        // Only the path: `baseURL` puts the org address in front.
        await this.page.goto('/lightning/o/Lead/list?filterName=AllOpenLeads');
    }

    // Clicks New and leaves the empty form open.
    // Called by: tests/logged-in/lead-create.spec.ts.
    async openNewForm() {
        // click() waits until the button is there and can be clicked.
        await this.newButton.click();
    }

    // Fills the two boxes a user must fill, then saves. The form must be open.
    // Called by: tests/logged-in/lead-create.spec.ts.
    async fillAndSave(lastName: string, company: string) {
        // fill() puts the whole text in at once: fine for normal boxes.
        await this.lastNameBox.fill(lastName);
        // The second box the user must fill.
        await this.companyBox.fill(company);
        // Save. Whether it worked is checked by the test, not here.
        await this.saveButton.click();
    }
}
