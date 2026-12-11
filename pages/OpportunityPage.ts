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
// =============================================================================

import type { Page, Locator } from '@playwright/test';

export class OpportunityPage {
    readonly page: Page;
    readonly newButton: Locator;
    readonly nameBox: Locator;
    readonly accountLookup: Locator;
    readonly closeDateBox: Locator;
    readonly stagePicklist: Locator;
    readonly saveButton: Locator;

    // Runs on `new OpportunityPage(page)` (our fixture does it): stores the tab
    // and describes each element. Nothing is clicked yet.
    constructor(page: Page) {
        this.page = page;
        this.newButton = page.getByRole('button', { name: 'New' });
        this.nameBox = page.getByRole('textbox', { name: 'Opportunity Name' });
        this.accountLookup = page.getByRole('combobox', { name: 'Account Name' });
        this.closeDateBox = page.getByRole('textbox', { name: 'Close Date' });
        this.stagePicklist = page.getByRole('combobox', { name: 'Stage' });
        this.saveButton = page.getByRole('button', { name: 'Save', exact: true });
    }

    // Opportunities list view (a path: `baseURL` adds the org address).
    async goto() {
        await this.page.goto('/lightning/o/Opportunity/list');
    }

    // New → fill the form → Save. Two values, in this order: the Opportunity's
    // name, then the name of an existing Account to link it to.
    // Call goto() first: New is on the list view.
    async createOpportunity(name: string, accountName: string) {
        await this.newButton.click();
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
        // Picklist: open it, then pick the value.
        await this.stagePicklist.click();
        await this.page.getByRole('option', { name: 'Prospecting' }).click();
        await this.saveButton.click();
    }
}