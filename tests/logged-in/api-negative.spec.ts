// =============================================================================
// api-negative.spec.ts: negative API tests (`logged-in` project)
// -----------------------------------------------------------------------------
// A happy-path API test proves the call works. These prove Salesforce REFUSES
// bad requests, with the right status code AND the right reason (errorCode).
// Checking both matters: the same 401 can mean different things (a fake token
// gives INVALID_SESSION_ID; the "[REDACTED] …" text we once sent by mistake gave
// INVALID_AUTH_HEADER, because it wasn't even shaped like a token).
//
//   Test                               Sends                        Expects
//   1. no Name → 400                   POST, data {}                400 REQUIRED_FIELD_MISSING
//   2. bad token → 401                 POST, "Bearer fake-token"    401 INVALID_SESSION_ID
//   3. record that doesn't exist → 404 GET  …/Account/001000000000000AAA   404 NOT_FOUND
//
// Why these don't use createAccount(): it insists on 201 and would fail before
// we could check the error. So each test sends its own request, using
// getSession() for the address, version and (where wanted) the real token.
// None of these creates a record, so nothing needs cleaning up. (If test 2 ever
// wrongly succeeded it would create "Should never be created": that would be a
// real security bug, and the record would be easy to spot.)
//
// Salesforce error replies are a LIST: [ { message, errorCode, fields } ].
// `body[0]` = the first item in that list (counting starts at 0).
//
// Not a browser test: these only need the CLI session (getSession), not the
// saved login. They sit in tests/logged-in/ for now; a separate `api` project
// with no browser would be cleaner later.
//
// HOW IT'S LINKED
//   fixtures/fixtures.ts   → our `test` and `expect` (`request` is built in)
//   utils/salesforceApi.ts → getSession(): token, org address, API version
//   this file              → sends the bad requests; expect() decides
// =============================================================================

// Our own `test` and `expect` from the fixtures file (one import line for all
// tests). These tests use only `request`, which Playwright builds in.
import { test, expect } from '../../fixtures/fixtures';
// getSession() gives the token, org address and API version from the CLI login
// (utils/salesforceApi.ts). We send the requests ourselves, because
// createAccount() would refuse to continue on anything but 201.
import { getSession } from '../../utils/salesforceApi';

// 1. A required field missing → 400 Bad Request.
// `async ({ request })` = this test asks only for Playwright's API client:
// no browser tab is opened.
test('creating an Account without a Name is rejected with 400', async ({ request }) => {
    // The curly brackets unpack the three values getSession() returns into
    // three names (destructuring). The CLI runs only on the first call.
    const { accessToken, instanceUrl, apiVersion } = getSession();

    // Same POST (= create) as createAccount; only the data is different.
    const response = await request.post(
        // Where: the Account object's REST address, e.g.
        // https://<your-org>.my.salesforce.com/services/data/v68.0/sobjects/Account
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account`,
        {
            // The real key, so the ONLY thing wrong is the missing field.
            headers: { Authorization: `Bearer ${accessToken}` },
            // `{}` = an empty object: no fields at all, so no Name.
            data: {},
        },
    );

    // The status code must be 400. A number, so no quotes.
    expect(response.status()).toBe(400);
    // Read the reply's JSON text into an object. For errors Salesforce sends a
    // LIST: [ { "message": "Required fields are missing: [Name]",
    //           "errorCode": "REQUIRED_FIELD_MISSING", "fields": ["Name"] } ]
    const body = await response.json();
    // body[0] = the first item in that list (counting starts at 0); check its
    // reason. Text, so in quotes.
    expect(body[0].errorCode).toBe('REQUIRED_FIELD_MISSING');
});

// 2. A bad key → 401 Unauthorized.
test('a request with a bad token is rejected with 401', async ({ request }) => {
    // Only the address and version: the token is deliberately fake, so we
    // don't take the real one.
    const { instanceUrl, apiVersion } = getSession();

    // A normal, valid create request...
    const response = await request.post(
        // ...to the right address...
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account`,
        {
            // ...with the wrong key: the right shape ("Bearer <something>"),
            // but a made-up value. Backticks with no ${} = plain text.
            headers: { Authorization: `Bearer fake-token` },
            // Valid data, so the ONLY thing wrong is the key. If this record
            // ever appeared in the org, the API would be accepting bad keys:
            // a security defect.
            data: { Name: 'Should never be created' },
        },
    );

    // The status code must be 401 (not authorised).
    expect(response.status()).toBe(401);
    // Reply: [ { "message": "Session expired or invalid", "errorCode": "INVALID_SESSION_ID" } ]
    const body = await response.json();
    // The reason must be an invalid session (a token that isn't badly shaped,
    // just not real). A redacted placeholder once gave INVALID_AUTH_HEADER.
    expect(body[0].errorCode).toBe('INVALID_SESSION_ID');
});

// 3. A record that doesn't exist → 404 Not Found.
test('reading an Account that does not exist returns 404', async ({ request }) => {
    // All three this time: the key must be real, so the ONLY thing wrong is
    // the record Id.
    const { accessToken, instanceUrl, apiVersion } = getSession();

    // GET = read one record. The Id goes at the end of the address.
    const response = await request.get(
        // 001000000000000AAA is shaped like an Account Id (prefix 001,
        // 18 characters) but belongs to no record.
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account/001000000000000AAA`,
        {
            // A GET sends no data: only the key in the headers.
            headers: { Authorization: `Bearer ${accessToken}` },
        }
    );

    // The status code must be 404 (not found).
    expect(response.status()).toBe(404);

    // Reply: [ { "errorCode": "NOT_FOUND", "message": "The requested resource does not exist" } ]
    const body = await response.json();
    // The reason must be NOT_FOUND. (A typo in the ADDRESS could also give
    // 404, which is why the message check matters less than knowing what we sent.)
    expect(body[0].errorCode).toBe('NOT_FOUND');
});
