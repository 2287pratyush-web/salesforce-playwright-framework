// =============================================================================
// names.ts: unique names for test data
// -----------------------------------------------------------------------------
// Every test that creates a record names it with uniqueName(...), so no two
// records made by the suite share a name, even when tests run in parallel.
// History: names were `PW Account ${Date.now()}`. In a full run, two tests on
// different workers asked for the time in the same millisecond, got the same
// name, and the Opportunity test's lookup then found TWO matching Accounts
// (strict mode violation). Unique per run is not unique per test in parallel.
// =============================================================================

// `prefix` = what the record is, e.g. 'PW Account'. Returns text (`: string`),
// e.g. "PW Account 3f9a2c1e".
// crypto.randomUUID() = a random ID (built into Node); .slice(0, 8) keeps the
// first 8 characters: about 4 billion combinations, still short to read.
export function uniqueName(prefix: string): string {
    return `${prefix} ${crypto.randomUUID().slice(0, 8)}`;
}
