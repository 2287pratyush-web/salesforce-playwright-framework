// =============================================================================
// account.spec.ts: Accounts tab smoke test (`logged-in` project)
// -----------------------------------------------------------------------------
// Opens the Accounts list view and checks the URL. It lives in tests/logged-in/,
// so the `logged-in` project picks it up by folder: it runs after `setup` and
// starts with the saved session. Nothing had to be added to the config.
// History: when the config listed file names one by one, this new file was
// skipped silently (8 tests listed, not 9). The folder-based `testMatch` fixed it.
// Next: grows into the Account → Opportunity end-to-end test.
// =============================================================================

// Our own `test` (it knows our fixtures) and `expect`.
// `../../` = go up two folders (logged-in/ → tests/ → project root), then into
// fixtures/. One `../` too few gives "Cannot find module" and stops the whole run.
import { test, expect } from '../../fixtures/fixtures';

// `{ page }` = a fresh browser tab, already logged in by the project's key card.
test('Accounts tab opens', async ({ page }) => {
    // A path only: `baseURL` (from .env) puts the org address in front.
    // /lightning/o/Account/list = the Accounts list view.
    await page.goto('/lightning/o/Account/list');
    // Web-first assertion: keeps checking the URL for up to 5 s, so it waits
    // for Lightning's redirect instead of failing on the first look.
    // `/Account/` = a regex: the URL contains "Account" anywhere.
    await expect(page).toHaveURL(/Account/);
});
