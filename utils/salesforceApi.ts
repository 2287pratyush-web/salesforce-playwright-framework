// =============================================================================
// salesforceApi.ts: create and delete test data through the Salesforce REST API
// -----------------------------------------------------------------------------
// Problem it solves: tests that only NEED an Account (a precondition) used to
// create it by clicking New → typing → Save. That is slow, breaks when a button
// or spinner changes, and left the records behind in the org (53 Accounts had
// piled up in the dev org). One API call does the same in well under a second
// and returns the new record's Id, so the record can be deleted afterwards.
// It is the code version of what Data Loader or Postman does: send a request
// straight to Salesforce, with no page in between.
//
// What happens when the `testAccount` fixture runs, in order:
//   1. createAccount(request, name) calls getSession(), which gets three things
//      the API call needs from the Salesforce CLI already logged in here:
//        - the access token (the key)        ← `sf org auth show-access-token`
//        - the org address (instanceUrl)     ← `sf org display`
//        - the API version, e.g. 68.0        ← `sf org display`
//      Each command gives only part of this (see the table above getSession).
//      The answer is remembered, so the commands run once per worker.
//   2. createAccount sends a POST (= create) with the Account's Name, checks
//      the answer is 201 (= created) and returns the new Id.
//   3. After the test, deleteAccount(request, id) sends a DELETE for that Id
//      and checks the answer is 204 (= deleted, nothing sent back).
// The `leadName` fixture uses only the last helper, deleteLeadByName: the TEST
// creates that Lead on the screen, so it is found by name and then deleted.
// getSession() is also exported on its own: the negative tests use it to get
// the address (and, where wanted, the real token) for requests that are
// MEANT to be refused, which createAccount would not let them send.
//
// The token is NEVER printed or logged: it is a live key to the org.
//
// Status codes these helpers can fail with (shown in the error message):
//   201 created · 204 deleted · 400 bad fields · 401 bad key · 404 wrong address
//
// HOW IT'S LINKED
//   Used by:   fixtures/fixtures.ts → the `testAccount` fixture (createAccount
//              before the test, deleteAccount after `use`), which
//              tests/logged-in/api-data.spec.ts asks for; and the `leadName`
//              fixture (deleteLeadByName after `use`), which
//              tests/logged-in/lead-create.spec.ts asks for;
//              tests/logged-in/api-negative.spec.ts → getSession() only, to
//              send deliberately bad requests (400 / 401 / 404) itself.
//   Calls:     the Salesforce CLI (`sf`), twice, through Node's execSync;
//              then the org's REST API through Playwright's `request` fixture.
//   Reads:     SF_ORG_ALIAS from .env (loaded by dotenv in playwright.config.ts),
//              the same alias tests/auth.setup.ts uses for `sf org open`.
//   Needs:     the Salesforce CLI installed and logged in to that org.
// =============================================================================

// `execSync` = Node's way to run a terminal command from code and WAIT for its
// answer (also used in tests/auth.setup.ts for `sf org open`).
import { execSync } from 'node:child_process';
// `expect` = Playwright's checker. `type APIRequestContext` = the TYPE of
// Playwright's `request` fixture (its built-in API client: like `page`, but no
// browser). `type` means "only used to describe a value"; nothing runs.
import { expect, type APIRequestContext } from '@playwright/test';

// ---- The three things every API call needs ----------------------------------
// A TypeScript type: the shape of the object getSession() returns.
type Session = { accessToken: string; instanceUrl: string; apiVersion: string };

// Remembers the Session after the first call. `| undefined` = it starts empty.
// Same idea as logging in once in setup instead of in every test: the two CLI
// commands take ~1–2 s together, so they run once and the answer is reused.
let cached: Session | undefined;

// ---- sfJson: run ONE `sf` command and return its answer ---------------------
// Written once, called twice by getSession() (once per command), the way
// createAccount in pages/AccountPage.ts is written once and used by two tests.
// Worked example: sfJson('sf org display')
//   1. `${command}` is replaced by the text passed in ('sf org display') and
//      the alias + --json are added after it, so the terminal receives:
//        sf org display --target-org AFDevOrg1 --json
//      (backticks + ${} = a template literal: puts values into the text)
//   2. execSync runs it and waits; `.toString()` turns the output into text.
//      FORCE_COLOR: '0' stops the CLI adding colour codes, which would break
//      the JSON (the same problem tests/auth.setup.ts had).
//   3. JSON.parse turns that text into an object. The CLI always answers
//      `{ status, result }`, so `.result` keeps only the useful part.
// Called by: getSession() (the lines `const org = …` and `const auth = …`).
function sfJson(command: string) {
    // Steps 1 + 2: build the full command, run it, wait, keep its output as text.
    // `{ ...process.env, FORCE_COLOR: '0' }` = copy every environment variable
    // (so `sf` still finds its login) and add one that turns colours off.
    const output = execSync(`${command} --target-org ${process.env.SF_ORG_ALIAS} --json`,
        { env: { ...process.env, FORCE_COLOR: '0' } }).toString();
    // Step 3: text → object, then keep only its `result` part.
    return JSON.parse(output).result;
}

// ---- getSession: the token, the org address and the API version -------------
// Why TWO commands: each one gives only part of what we need.
//
//   Command                         accessToken          instanceUrl  apiVersion
//   sf org display                  "[REDACTED] Use …"   yes          yes (68.0)
//   sf org auth show-access-token   the real token       missing      missing
//
// History (12 Dec 2026, two real failures):
//   - only `sf org display` → newer CLI versions hide the token and return the
//     text "[REDACTED] Use 'sf org auth show-access-token' to view". That text
//     was sent as the key → 401 Unauthorized.
//   - only `sf org auth show-access-token` → real token, but instanceUrl and
//     apiVersion were undefined, so the address became
//     "undefined/services/data/vundefined/…" → 404 Not Found.
//   - fix: run both and take each value from the command that has it.
// Called by: createAccount(), deleteAccount() and deleteLeadByName() below, and by
// tests/logged-in/api-negative.spec.ts (`export` lets other files import it),
// which sends deliberately BAD requests the helpers would refuse to send.
export function getSession(): Session {
    // `!cached` = "nothing remembered yet": true only on the first call.
    if (!cached) {
        // Command 1: org address + API version (its token is only REDACTED text).
        const org = sfJson('sf org display');
        // Command 2: the real token (--json, added by sfJson, also skips the
        // CLI's "are you sure?" prompt). This answer holds ONLY accessToken.
        const auth = sfJson('sf org auth show-access-token');
        // Build the Session, taking each value from the command that has it.
        cached = {
            accessToken: auth.accessToken, // from command 2
            instanceUrl: org.instanceUrl,  // from command 1
            apiVersion: org.apiVersion,    // from command 1
        };
    }
    // From the second call on, this is the remembered answer: no CLI runs.
    return cached;
}

// ---- createAccount: one REST call creates an Account ------------------------
// `request` = Playwright's API client, handed in by the caller.
// `name`    = the Account's name (the fixture makes it with uniqueName()).
// Returns the new record's Id (e.g. "001g8…"), so it can be opened or deleted.
// `async` + `Promise<string>` = it takes time (a network call), so callers
// write `await createAccount(...)`, and the answer is a piece of text.
// Called by: the `testAccount` fixture in fixtures/fixtures.ts (before `use`).
export async function createAccount(request: APIRequestContext, name: string): Promise<string> {
    // Get the three things (runs the CLI only on the first call). The curly
    // brackets unpack the Session into three separate names (destructuring).
    const { accessToken, instanceUrl, apiVersion } = getSession();

    // POST = "create". The object's API name goes at the end of the address:
    // https://<your-org>.my.salesforce.com/services/data/v68.0/sobjects/Account
    const response = await request.post(
        // Where to send it (the Account object's REST address).
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account`,
        // What to send with it: the key (headers) and the fields (data).
        {
            // The key, sent the standard way: "Authorization: Bearer <token>"
            // (in Postman: the Authorization tab).
            headers: { Authorization: `Bearer ${accessToken}` },
            // The record's fields. `name` has NO quotes: it is the value passed
            // in, not the word "name".
            data: { Name: name },
        },
    );

    // 201 = created. Anything else (401 bad key, 404 wrong address, 400 bad
    // fields) fails here, with the real status code in the error message.
    expect(response.status()).toBe(201);
    // Salesforce answers e.g. { "id": "001g8…", "success": true, "errors": [] }.
    const body = await response.json();
    // Hand the new Id back to the caller.
    return body.id;
}

// ---- deleteAccount: one REST call deletes an Account ------------------------
// Same shape as createAccount, with three differences:
//   - DELETE instead of POST;
//   - the record's Id goes at the end of the address (which record to delete);
//   - no `data` (nothing to send) and no body back, so the success code is
//     204 ("done, nothing to send back"), not 201.
// `Promise<void>` = it takes time but returns nothing.
// Called by: the `testAccount` fixture in fixtures/fixtures.ts (after `use`,
// so it runs even when the test fails: proven 12 Dec by breaking the test).
export async function deleteAccount(request: APIRequestContext, id: string): Promise<void> {
    // The same three things as createAccount (the CLI doesn't run again: cached).
    const { accessToken, instanceUrl, apiVersion } = getSession();

    // e.g. …/services/data/v68.0/sobjects/Account/001g8…
    const response = await request.delete(
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account/${id}`,
        // Only the key: a DELETE sends no data.
        { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    // 204 = deleted. 404 here would mean the record was already gone.
    expect(response.status()).toBe(204);
}

// ---- deleteLeadByName: find a Lead by its last name, then delete it ---------
// Why by name and not by Id: the test creates this Lead on the screen, so its Id
// is only known AFTER the save. If the test fails right after clicking Save, there
// is no Id to use. The name is known BEFORE the click, so it always works.
// (Proven 29 Dec 2026: the first version read the Id from the page address, and a
// test that failed early left its Lead in the org.)
// Why it looks more than once: after a failed test, Salesforce may still be busy
// saving. It looks for up to 10 seconds. After a passed test the Lead is there on
// the first look, so nothing is slowed down.
// Finding nothing is not an error: the test may have failed before Save.
// Called by: the `leadName` fixture in fixtures/fixtures.ts (after `use`).
export async function deleteLeadByName(request: APIRequestContext, lastName: string): Promise<void> {
    // Key, org address and API version (from memory after the first call).
    const { accessToken, instanceUrl, apiVersion } = getSession();
    // The start of every address below, and the key sent with each request.
    const api = `${instanceUrl}/services/data/v${apiVersion}`;
    // "Authorization: Bearer <token>", as in createAccount.
    const headers = { Authorization: `Bearer ${accessToken}` };
    // Make the name safe to put between quotes in a query: a quote inside it must
    // be written \' (e.g. O'Brien → O\'Brien), and a backslash \\.
    const safeName = lastName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    // SOQL = Salesforce's query language: "give me the Id of every Lead with this
    // last name".
    const soql = `SELECT Id FROM Lead WHERE LastName = '${safeName}'`;

    // Stop looking at this moment: now + 10 seconds (10_000 ms).
    const stopAt = Date.now() + 10_000;
    // Look, and look again every second, until it is found or time is up.
    while (true) {
        // Send the query. `params` puts it in the address as ?q=SELECT…
        const found = await request.get(`${api}/query`, { headers, params: { q: soql } });
        // 200 = OK, here is the answer.
        expect(found.status()).toBe(200);
        // One entry per Lead found; an empty list means none (yet).
        const { records } = await found.json();
        // Names are unique per test, so this is normally one Lead.
        for (const record of records) {
            // Delete that Lead by its Id.
            const deleted = await request.delete(`${api}/sobjects/Lead/${record.Id}`, { headers });
            // 204 = deleted, nothing sent back.
            expect(deleted.status()).toBe(204);
        }
        // Found and deleted, or out of time: finished.
        if (records.length > 0 || Date.now() > stopAt) return;
        // Wait one second before looking again.
        await new Promise((resolve) => setTimeout(resolve, 1_000));
    }
}
