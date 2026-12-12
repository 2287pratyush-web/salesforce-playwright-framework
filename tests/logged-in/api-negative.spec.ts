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

import { test, expect } from '../../fixtures/fixtures';
import { getSession } from '../../utils/salesforceApi';

// 1. A required field missing → 400 Bad Request.
test('creating an Account without a Name is rejected with 400', async ({ request }) => {
    const { accessToken, instanceUrl, apiVersion } = getSession();

    // Same POST as createAccount, but `data: {}` = no fields at all.
    const response = await request.post(
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account`,
        {
            headers: { Authorization: `Bearer ${accessToken}` },
            data: {},
        },
    );

    // 400 is a number (no quotes); the error code is text (in quotes).
    expect(response.status()).toBe(400);
    // Reply: [ { "message": "Required fields are missing: [Name]",
    //            "errorCode": "REQUIRED_FIELD_MISSING", "fields": ["Name"] } ]
    const body = await response.json();
    expect(body[0].errorCode).toBe('REQUIRED_FIELD_MISSING');
});

// 2. A bad key → 401 Unauthorized.
test('a request with a bad token is rejected with 401', async ({ request }) => {
    // Only the address and version: the token is deliberately fake.
    const { instanceUrl, apiVersion } = getSession();

    const response = await request.post(
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account`,
        {
            // Right shape ("Bearer <something>"), wrong key.
            headers: { Authorization: `Bearer fake-token` },
            data: { Name: 'Should never be created' },
        },
    );

    expect(response.status()).toBe(401);
    // Reply: [ { "message": "Session expired or invalid", "errorCode": "INVALID_SESSION_ID" } ]
    const body = await response.json();
    expect(body[0].errorCode).toBe('INVALID_SESSION_ID');
});

// 3. A record that doesn't exist → 404 Not Found.
// (Pratyush wrote this one from comments only, copying the tests above.)
test('reading an Account that does not exist returns 404', async ({ request }) => {
    // All three this time: the key must be real, so only the Id is wrong.
    const { accessToken, instanceUrl, apiVersion } = getSession();

    // GET = read. 001000000000000AAA is shaped like an Account Id (prefix 001,
    // 18 characters) but belongs to no record. A GET sends no data: only headers.
    const response = await request.get(
        `${instanceUrl}/services/data/v${apiVersion}/sobjects/Account/001000000000000AAA`,
        {
            headers: { Authorization: `Bearer ${accessToken}` },
        }
    );

    expect(response.status()).toBe(404);

    // Reply: [ { "errorCode": "NOT_FOUND", "message": "The requested resource does not exist" } ]
    const body = await response.json();
    expect(body[0].errorCode).toBe('NOT_FOUND');
});
