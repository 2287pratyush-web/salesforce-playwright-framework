// =============================================================================
// home.spec.ts: the "door test" (runs in the `logged-in` project)
// -----------------------------------------------------------------------------
// One tiny test that opens Salesforce Home and checks we got there. It only
// passes when the browser is logged in, so it proves the login works.
// History: with no login it was redirected to the login page (the problem);
// with the saved key card it passed in 2.9 s (the fix).
// The org address is NOT in this file: it comes from `.env` (SF_BASE_URL) via
// `baseURL` in playwright.config.ts, so the same test runs against any org.
//
// HOW IT'S LINKED
//   Run by:  the `logged-in` project in playwright.config.ts (folder match),
//            after `setup` (tests/auth.setup.ts) has saved the key card.
//   Uses:    the key card playwright/.auth/admin.json (loaded by the project)
//            and `baseURL` (from .env) for the goto() path.
//   Calls:   only Playwright's built-in `page`; no page objects or fixtures.
// =============================================================================

// `test` declares a test; `expect` checks results.
// This file imports Playwright's own `test`, not ours from fixtures/: it only
// needs the built-in `page`. Works the same; switching it to our fixtures
// import would match the other logged-in files.
import { test, expect } from '@playwright/test';

// Kept as a learning example, switched off: this is how ONE file could load
// the key card by itself. Not needed: the `logged-in` project in
// playwright.config.ts already gives it to every test here. Setting it in two
// places is risky: change one path and not the other, and tests fail with
// "file not found" (the user.json bug).
// test.use({ storageState: 'playwright/.auth/admin.json' });

// A test called 'Home page opens'.
// `async ({ page }) => { ... }`: Playwright hands the test a fresh browser
// tab (`page`), already loaded with the key card's cookies.
test('Home page opens', async ({ page }) => {
    // Go to Home. Only the PATH is written here; Playwright puts `baseURL`
    // (the org address from `.env`) in front because the path starts with `/`.
    // Never write the word baseURL inside the quotes: in quotes it's just text
    // (that sent the browser to /baseURL/... → a 404 page).
    // `await` = wait for the page to load before the next line.
    await page.goto('/lightning/page/home');
    // Check the address bar contains lightning/page/home.
    // In the regex `/lightning\/page\/home/`, `\/` is a real slash (a bare `/`
    // would end the regex). If we were logged out, Salesforce would redirect
    // to the login page and this check would fail.
    await expect(page).toHaveURL(/lightning\/page\/home/);
});
