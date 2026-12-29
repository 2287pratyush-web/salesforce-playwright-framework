// =============================================================================
// auth.setup.ts: the login step (run by the `setup` project in playwright.config.ts)
// -----------------------------------------------------------------------------
// Problem it solves: every test starts in a fresh browser with no cookies, so
// Salesforce would show the login page every time. Typing a password in every
// test is slow, and MFA / verification codes would block a robot anyway.
//
// What it does, in order:
//   1. asks the Salesforce CLI (already logged in on this machine) for a
//      one-time login link to the org's Home page
//   2. opens that link, so the browser is logged in without a password or MFA
//   3. checks we really landed on Home
//   4. saves the browser's cookies to a file (the "key card"), which the
//      `logged-in` project gives to every test that needs a session
//
// It runs ONCE per test run, before the logged-in tests (see `dependencies`).
//
// History (29 Dec 2026): this step failed on "Change Your Password" although no
// password is ever typed here. The user's password had expired, and Salesforce
// showed that page after opening the login link. Fix: change the password in
// the org, not the code.
//
// HOW IT'S LINKED
//   Run by:    the `setup` project in playwright.config.ts (testMatch .setup.ts).
//   Reads:     SF_ORG_ALIAS from .env (loaded by dotenv in playwright.config.ts).
//   Writes:    playwright/.auth/admin.json, which the `logged-in` project loads
//              into every test's browser (home, account, opportunity tests).
//   Needs:     the Salesforce CLI (`sf`) installed and logged in to that org.
// =============================================================================

// `test as setup`: import Playwright's `test` function but call it `setup` here,
// so the file reads as "a setup step", not "a test". It works exactly the same.
// `expect` = Playwright's checker (assertions).
import { test as setup, expect } from '@playwright/test';

// `execSync` = Node's way to run a terminal command from code and WAIT for its
// output ("Sync" = synchronous: nothing else happens until it finishes).
// `node:child_process` = Node's built-in module for running other programs.
import { execSync } from 'node:child_process';

// Where the key card is saved. The `logged-in` project in playwright.config.ts
// reads the SAME path; if the two ever differ, logged-in tests fail with
// "file not found". The folder playwright/.auth/ is git-ignored: the file holds
// a live session, so it must never be committed.
const authFile = 'playwright/.auth/admin.json';

// One setup step called 'log in as admin'. `async ({ page }) => { ... }` means:
// "a function that receives a browser tab (`page`) from Playwright and may
// `await` slow things like page loads".
setup('log in as admin', async ({ page }) => {
    // 1. Ask the CLI for a one-time login link. NEVER console.log it.
    //    The command, piece by piece:
    //      sf org open                 = "open this org in a browser"
    //      --url-only                  = don't open a browser, just give me the link
    //      --path lightning/page/home  = land on the Home page
    //      --target-org <alias>        = which org (always name it; never rely on the default)
    //      --json                      = answer in JSON so code can read it
    //    The alias comes from `.env` (SF_ORG_ALIAS=...), because every person's
    //    CLI uses its own nickname for an org, and UAT has a different one.
    //    The command is in BACKTICKS ` `, a template literal: `${ ... }` inside
    //    it is code, and its VALUE goes into the text (e.g. AFDevOrg1).
    //    In normal quotes ' ' it would just be the letters "process.env...".
    //    If SF_ORG_ALIAS is missing, the text becomes "--target-org undefined"
    //    and the CLI fails with "no org found", so setup fails.
    //    FORCE_COLOR: '0' turns off the CLI's colour codes, which otherwise get
    //    mixed into the text and break JSON.parse (one of the 3 real problems we hit).
    //    `.toString()` turns the raw output bytes into text.
    const output = execSync(`sf org open --url-only --path lightning/page/home --target-org ${process.env.SF_ORG_ALIAS} --json`, { env: { ...process.env, FORCE_COLOR: '0' } }).toString();
    //    JSON.parse turns the text into an object; the link is at result.url.
    //    The link contains a live session id: whoever has it is logged in.
    //    That's why it's never printed or logged.
    const loginUrl = JSON.parse(output).result.url;

    // 2. Open the link: the browser follows it and Salesforce logs it in.
    await page.goto(loginUrl);

    // 3. Check we landed on Home (same check as home.spec.ts).
    //    Web-first assertion: keeps checking the URL for up to 15 seconds
    //    (15_000 ms; the `_` is just a readable separator). Raised from the 5 s
    //    default because this login redirect measured ~4 s. If we never reach
    //    Home, setup fails here and the logged-in tests are skipped.
    await expect(page).toHaveURL(/lightning\/page\/home/, { timeout: 15_000 });

    // 4. Save the session to the key card file.
    //    `page.context()` = this test's browser session (its cookies and storage).
    //    `.storageState({ path })` writes them to the file.
    await page.context().storageState({ path: authFile });
});
