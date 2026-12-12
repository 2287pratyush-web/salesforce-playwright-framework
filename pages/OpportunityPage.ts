// =============================================================================
// OpportunityPage: page object for Salesforce Opportunities (Lightning)
// -----------------------------------------------------------------------------
// Locators and actions for the New Opportunity form, so a test creates an
// Opportunity with one call: createOpportunity(name, accountName).
// Two kinds of list field (role `combobox`; each choice is an `option`):
//   - Account Name is a LOOKUP: it searches records as keys are typed.
//   - Stage is a PICKLIST: a fixed list set up by an admin.
// A recorded version clicked `[id="1007:0"]` for BOTH lists: Salesforce's
// generated ids aren't tied to a field, so they're never used here.
// Assertions are left to the tests.
//
// HOW IT'S LINKED
//   Built by:  the `opportunityPage` fixture in fixtures/fixtures.ts.
//   Used by:   tests/logged-in/opportunity.spec.ts (step 2).
//   Needs:     an Account that already exists (the test makes one first with
//              AccountPage.createAccount) and its name, for the lookup.
//   Uses:      `baseURL` from playwright.config.ts (filled from .env) in goto().
// =============================================================================

// Only the TYPES Page (a browser tab) and Locator (an element finder).
import type { Page, Locator } from '@playwright/test';

// A blueprint; the fixture builds one with `new OpportunityPage(page)`.
export class OpportunityPage {
    // The test's browser tab (same tab as the test's `page`).
    readonly page: Page;
    // "New" button on the Opportunities list view.
    readonly newButton: Locator;
    // "Opportunity Name" box on the form.
    readonly nameBox: Locator;
    // "Account Name": a LOOKUP (combobox that searches Accounts as you type).
    readonly accountLookup: Locator;
    // "Close Date" box (typed as text in the user's date format).
    readonly closeDateBox: Locator;
    // "Stage": a PICKLIST (combobox with a fixed list of values).
    readonly stagePicklist: Locator;
    // "Save" button on the form.
    readonly saveButton: Locator;

    // Runs on `new OpportunityPage(page)` (our fixture does it): stores the tab
    // and describes each element. Nothing is clicked yet.
    constructor(page: Page) {
        // Keep the tab for goto() and for the two option clicks below.
        this.page = page;
        // Each line: find by role + the label a user sees. All used in
        // createOpportunity(). `combobox` = a field that opens a list.
        this.newButton = page.getByRole('button', { name: 'New' });                 // the list view's New button
        this.nameBox = page.getByRole('textbox', { name: 'Opportunity Name' });     // the name field
        this.accountLookup = page.getByRole('combobox', { name: 'Account Name' });  // the Account lookup
        this.closeDateBox = page.getByRole('textbox', { name: 'Close Date' });      // the date field
        this.stagePicklist = page.getByRole('combobox', { name: 'Stage' });         // the Stage picklist
        this.saveButton = page.getByRole('button', { name: 'Save', exact: true });  // exact: not "Save & New"
    }

    // Opens the Opportunities list view (a path: `baseURL` adds the org address).
    // Called by: opportunity.spec.ts step 2, before createOpportunity().
    async goto() {
        // Go to the Opportunities list (path only; baseURL adds the org address).
        await this.page.goto('/lightning/o/Opportunity/list');
    }

    // New → fill the form → Save. Two values, in this order: the Opportunity's
    // name, then the name of an existing Account to link it to.
    // Call goto() first: New is on the list view.
    // Called by: opportunity.spec.ts as createOpportunity(oppName, accountName):
    // oppName arrives here as `name`, accountName as `accountName` (by position).
    // After Save, Salesforce opens the new Opportunity's record page; the TEST
    // checks its heading and the link to the Account.
    async createOpportunity(name: string, accountName: string) {
        // Click "New": the New Opportunity form opens.
        await this.newButton.click();
        // Type the Opportunity's name (e.g. "PW Opp 7c1d02ab").
        await this.nameBox.fill(name);
        // Lookup: fill() pastes the text at once and the search never starts;
        // pressSequentially types key by key, like a person.
        await this.accountLookup.pressSequentially(accountName);
        // Pick the result. Built here, not in the constructor, because the name
        // changes every run. exact: true skips "Show more results for <name>".
        await this.page.getByRole('option', { name: accountName, exact: true }).click();
        // Must match the user's locale (month/day/year here), or Save is refused
        // with "Your entry does not match the allowed format". Fixed date for now:
        // it will need to be computed once it's in the past.
        await this.closeDateBox.fill('12/31/2026');
        // Picklist: click Stage to open its list, then click the value. Each
        // choice in the list has role `option`; 'Prospecting' never changes, so
        // a fixed name is fine here.
        // Open the Stage list...
        await this.stagePicklist.click();
        // ...and click the 'Prospecting' choice in it.
        await this.page.getByRole('option', { name: 'Prospecting' }).click();
        // Click "Save": Salesforce saves (if every field is valid) and opens the
        // record page. If a field is wrong (e.g. date format), the form stays
        // open with an error, and the TEST's heading check fails.
        await this.saveButton.click();
    }
}