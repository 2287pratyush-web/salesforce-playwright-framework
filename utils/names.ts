// =============================================================================
// names.ts: unique names for test data
// -----------------------------------------------------------------------------
// Every test that creates a record names it with uniqueName(...), so no two
// records made by the suite share a name, even when tests run in parallel.
// History: names were `PW Account ${Date.now()}`. In a full run, two tests on
// different workers asked for the time in the same millisecond, got the same
// name, and the Opportunity test's lookup then found TWO matching Accounts
// (strict mode violation). Unique per run is not unique per test in parallel.
//
// HOW IT'S LINKED
//   Used by: tests/logged-in/account.spec.ts (`creates an Account`),
//            tests/logged-in/opportunity.spec.ts (Account and Opportunity names),
//            fixtures/fixtures.ts → the `testAccount` fixture ('PW API Account')
//            and the `leadName` fixture ('PW Lead').
//   The name it returns is then handed to AccountPage.createAccount() /
//   OpportunityPage.createOpportunity() / LeadPage.fillAndSave() (UI), or to
//   createAccount() in utils/salesforceApi.ts (API), and the tests check for it
//   on screen.
// =============================================================================

// `prefix` = what the record is, e.g. 'PW Account'. Returns text (`: string`),
// e.g. "PW Account 3f9a2c1e".
// crypto.randomUUID() = a random ID (built into Node); .slice(0, 8) keeps the
// first 8 characters: about 4 billion combinations, still short to read.
// `export function` = a reusable piece of code other files can import.
// Called by: account.spec.ts, opportunity.spec.ts, and the `testAccount` and
// `leadName` fixtures (fixtures/fixtures.ts).
export function uniqueName(prefix: string): string {
    // Backticks + `${}` (template literal): build the text from the prefix, a
    // space, and the first 8 characters of a random ID.
    // `return` = hand that text back to whoever called uniqueName().
    return `${prefix} ${crypto.randomUUID().slice(0, 8)}`;
}
