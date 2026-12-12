# Salesforce Playwright Framework

An enterprise-style test automation framework for Salesforce Lightning, built with Playwright and TypeScript.

> **Status:** in progress. Built step by step as a public portfolio project. See the roadmap below.

## Why this exists

Salesforce Lightning is hard to automate reliably: the page structure is generated at run time, IDs change between page loads, components sit inside shadow DOM, and Salesforce ships three releases a year. In ten years of testing Salesforce programmes, I've seen the same pattern: scripts built on brittle selectors break every release, the team stops trusting them, and regression goes back to manual, which is slow, expensive and a release risk. This framework shows how to build UI tests that survive Lightning and releases, and that fit into a CI quality gate.

## What's in it today

**Log in once, reuse the session** (`tests/auth.setup.ts`)

- Every Playwright test starts in a fresh browser with no cookies, so Salesforce would show the login page each time. Instead, a **setup project** logs in once per run and saves the session (`storageState`) to a git-ignored file; every logged-in test starts from that file.
- **No password or MFA code in the framework.** The setup step asks the Salesforce CLI, which is already authorised on the machine, for a one-time login link (`sf org open --url-only --json`). This avoids storing credentials and works with MFA turned on. The link carries a live session, so it is never printed or logged.
- **Two groups of tests (Playwright projects):** `logged-out` (no session needed) and `logged-in` (loads the saved session and depends on `setup`). If login breaks, only the logged-in tests are skipped; the rest still report.

**Page Object Model** (`pages/`)

- One class per screen holds its locators and actions; tests say *what* they do (`accountPage.createAccount(name)`), the page object knows *how*. A changed button is a one-line fix. No assertions inside page objects.
- `LoginPage`, `AccountPage` (`createAccount`) and `OpportunityPage` (`createOpportunity`, including the Account **lookup** and the Stage **picklist**).

**Fixtures** (`fixtures/fixtures.ts`)

- Our own Playwright fixtures, added with `test.extend`. A test asks for `loginPage`, `accountPage` or `opportunityPage` by name and gets the page object already built, so set-up code lives in one place instead of being repeated in every test. Each fixture is built fresh for every test that asks for it, so tests stay independent.
- `loginPage` also opens the login screen; the record-page fixtures don't navigate, because a test can ask for several and the test should decide where to go.
- `testAccount` creates an Account **through the REST API** before the test and **deletes it after**, in the fixture's clean-up step (after `use`), so it runs even when the test fails. This was checked by breaking a test on purpose: it went red and the record was still deleted.

**Test data through the REST API** (`utils/salesforceApi.ts`)

- Records a test only *needs* (preconditions) are created with one REST call instead of clicking through the UI: faster, not affected by UI changes, and the returned Id makes clean-up exact. Creating a record through the UI is still covered by its own test.
- `createAccount` (POST, expects 201) and `deleteAccount` (DELETE, expects 204), sent with Playwright's built-in `request` client.
- The access token and org address come from the Salesforce CLI session already on the machine; nothing is stored in the repo and the token is never logged. Newer CLI versions redact the token in `sf org display`, so the token is read with `sf org auth show-access-token` and the address and API version with `sf org display`.

**Tests**

- **Login page** (`tests/logged-out/login-page.spec.ts`): page loads with Username and Log In; the "Forgot Your Password?" journey; the Password screen after a username; the Remember me checkbox.
- **Home page opens** (`tests/logged-in/home.spec.ts`): a smoke test proving the saved session works.
- **Accounts** (`tests/logged-in/account.spec.ts`): the list view opens; **creates an Account** with a unique name and checks the record page.
- **Account → Opportunity end to end** (`tests/logged-in/opportunity.spec.ts`): creates an Account, then an Opportunity for it through the Account lookup and Stage picklist, and checks the Opportunity page links to *that* Account.
- **API set-up, UI check** (`tests/logged-in/api-data.spec.ts`): the `testAccount` fixture creates the Account through the API; the test opens its record page and checks the heading; the fixture deletes it afterwards.
- **Negative API tests** (`tests/logged-in/api-negative.spec.ts`): a missing required field returns 400 `REQUIRED_FIELD_MISSING`, a fake token 401 `INVALID_SESSION_ID`, an unknown record Id 404 `NOT_FOUND`. Each test checks the status code **and** the error code, because the same status can have different causes.
- **Waiting demo on a fake slow page** (`tests/logged-out/flaky-demo.spec.ts`): web-first assertions and auto-waiting instead of hard sleeps, on a small made-up page with random delays.

**Folder structure**

```
pages/            page objects: one class per screen (locators + actions, no assertions)
fixtures/         our Playwright fixtures (ready-made preconditions for tests)
utils/            small helpers shared by tests (unique test-data names, REST API calls)
tests/
  auth.setup.ts   the login step (setup project)
  logged-out/     tests that need no session (what CI runs today)
  logged-in/      tests that start with the saved session, after setup
playwright.config.ts   projects, retries, reporters, baseURL from .env
```

- **The folder decides the project.** Each project's `testMatch` picks up a whole folder (`/logged-in\/.*\.spec\.ts/`), not a list of file names. With a list, a new test file that nobody added was skipped silently; now a test is included just by saving it in the right folder, and a broken import in it fails the run loudly.
- Folders for reusable Lightning components (lookup, picklist, toast) and test data are added when the first file needs them, not as empty placeholders.

**How the tests are written**

- **Recordings are drafts.** Playwright's recorder (codegen) picked Salesforce's generated ids (`[id="1007:0"]`), which aren't tied to a field: the same id was clicked on two different lists, and one recorded test failed on one run and passed on the next. Recorded steps are rewritten with role locators, unique data and assertions before they join the suite.
- **Salesforce form traps handled:** a lookup only searches when keys are typed (`pressSequentially`, not `fill`); its list includes a "Show more results for…" option with the same text (`exact: true`); dates must match the user's locale.
- **Unique test data per test** (`utils/names.ts`: `uniqueName('PW Account')` → `PW Account 3f9a2c1e`). A timestamp alone wasn't enough: in a parallel run, two tests created Accounts in the same millisecond with the same name, and the lookup found both.
- Locators follow a priority list: role → label → text → test ID → CSS/XPath only as a last resort. We use role and name (`getByRole`), not XPath, because XPath depends on the page's structure, which changes with page loads and Salesforce releases.
- No hard waits (`waitForTimeout`): actions auto-wait and assertions retry.
- **No org details in the code.** The org address and CLI alias come from a git-ignored `.env` file (see `.env.example`); tests use paths only (`page.goto('/lightning/page/home')`), so the same tests run against Dev or UAT by changing configuration.

**Documentation that can't drift** (`tools/check-comments.mjs`)

- Every file opens with a header and a *HOW IT'S LINKED* block (what uses it, what it calls). A script checks, before every commit and on every PR, that each file's block names every file that imports it, that exported functions say who calls them, and that no stale notes ("is next") or exercise leftovers remain. Comment quality is still reviewed by a person; the structure and links are checked by the machine.

**Running and evidence**

- A GitHub Actions workflow runs on every pull request. **For now CI runs the `logged-out` project only**, because the CI machine has no Salesforce login yet; logged-in tests are run locally before each PR. CI authentication is on the roadmap.
- Screenshots and a page snapshot on failure; a trace is recorded on the first retry (locally, run with `--trace on`).

## How to run

Requires Node.js 22 or later. For the logged-in tests you also need the Salesforce CLI (`sf`) authorised to a Developer org.

```bash
npm ci                          # install the exact locked versions
npx playwright install          # first time only: download the browsers
cp .env.example .env            # then put your own org address and CLI alias in .env
npx playwright test             # run everything (setup logs in first)
npx playwright test --project=logged-out   # only the tests that need no login (what CI runs)
npm run report                  # open the HTML report
```

## Roadmap

- [x] Project set-up and first tests
- [x] Lightning locators and shadow DOM
- [ ] Auto-waiting and web-first assertions: demo done; real Lightning spinners next, now that tests can log in
- [ ] Login once per persona with saved sessions: admin persona done (setup project + CLI login link); more personas next
- [x] Page Object Model: `LoginPage`, `AccountPage`, `OpportunityPage`
- [x] Framework structure, fixtures, API test data: fixtures for all page objects, folder-based structure, REST API test data with clean-up in a fixture, negative API tests
- [ ] More records through the API (Opportunity test still creates its Account through the UI); a separate browser-less `api` project
- [x] First end-to-end test: Account → Opportunity, with a lookup and a picklist
- [ ] CI logs in to Salesforce, so logged-in tests run on every PR

## Security

- Org settings live in a local `.env` file (and in CI secrets later), which `.gitignore` excludes; `.env.example` lists the variable names only. No secrets, usernames or org IDs are committed.
- The saved session (`playwright/.auth/`) holds live session cookies, so it is git-ignored and treated as a secret.
- The CLI login link contains a session ID, so the setup step never prints it. When CI starts logging in, its logs and error messages must be checked so a session ID can't leak there.
- All test data is synthetic.
