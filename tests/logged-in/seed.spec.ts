// =============================================================================
// seed.spec.ts: the starting point for the Playwright Test Agents
// -----------------------------------------------------------------------------
// The agents (planner, generator, healer) are AI helpers that work in a real
// browser. Before the planner or generator starts, Playwright runs this test and
// leaves its page open, so the agent begins logged in, on the Leads list. (The
// healer doesn't need it: it starts from the failing test itself.)
// Think of it as the Preconditions line of a manual test case.
//
// Two jobs:
//   1. STARTING POINT  logged in, Leads list open, and checked (an empty seed
//                      would pass even on the login page).
//   2. STYLE SAMPLE    the generator uses it as the example for its tests.
//
// Why it is in tests/logged-in/: `init-agents` saved it in tests/, where no
// project's `testMatch` looks, so Playwright found 0 tests. In this folder the
// `logged-in` project picks it up, and `setup` logs in first.
//
// HOW IT'S LINKED
//   Run by:   the `logged-in` project in playwright.config.ts (so it also runs
//             in every full run, as a quick "Leads list opens" check), and by
//             the agents in .claude/agents/ through .mcp.json.
//   Uses:     `test`/`expect` from fixtures/fixtures.ts; `baseURL` from .env;
//             the saved login written by tests/auth.setup.ts.
//   Calls:    only Playwright's built-in `page`; no page objects.
// =============================================================================

// Our own `test` and `expect` (from fixtures/), not Playwright's: the generator
// copies this file's style, so the import here is the one we want in its tests.
import { test, expect } from '../../fixtures/fixtures';

// `page` arrives already logged in: the `logged-in` project loads the saved
// login (storage state) before the first line runs.
test('seed', async ({ page }) => {
  // open the Leads list: /lightning/o/Lead/list
  await page.goto('/lightning/o/Lead/list');
  // check we really arrived, and weren't sent to the login page
  await expect(page).toHaveURL(/lightning\/o\/Lead/);
});
