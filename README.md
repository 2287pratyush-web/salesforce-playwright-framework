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
- `LoginPage`, `AccountPage` (`createAccount`), `LeadPage` (`fillAndSave`) and `OpportunityPage` (`createOpportunity`, including the Account **lookup** and the Stage **picklist**).

**Fixtures** (`fixtures/fixtures.ts`)

- Our own Playwright fixtures, added with `test.extend`. A test asks for `loginPage`, `accountPage`, `opportunityPage` or `leadPage` by name and gets the page object already built, so set-up code lives in one place instead of being repeated in every test. Each fixture is built fresh for every test that asks for it, so tests stay independent.
- `loginPage` also opens the login screen; the record-page fixtures don't navigate, because a test can ask for several and the test should decide where to go.
- `testAccount` creates an Account **through the REST API** before the test and **deletes it after**, in the fixture's clean-up step (after `use`), so it runs even when the test fails. This was checked by breaking a test on purpose: it went red and the record was still deleted.

- `leadName` gives the test a unique last name and, after the test, **finds that Lead by name and deletes it**. The name is known before Save, so clean-up still works when a test fails before the new record's Id is known.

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
- **Create a Lead with only the required fields** (`tests/logged-in/lead-create.spec.ts`): the default status, the success message, the record page, the name and the company. Drafted by Playwright's agents and then reviewed (see *AI-assisted tests*).
- **Leads list opens** (`tests/logged-in/seed.spec.ts`): also the starting point for the agents.
- **Negative API tests** (`tests/logged-in/api-negative.spec.ts`): a missing required field returns 400 `REQUIRED_FIELD_MISSING`, a fake token 401 `INVALID_SESSION_ID`, an unknown record Id 404 `NOT_FOUND`. Each test checks the status code **and** the error code, because the same status can have different causes.
- **Waiting demo on a fake slow page** (`tests/logged-out/flaky-demo.spec.ts`): web-first assertions and auto-waiting instead of hard sleeps, on a small made-up page with random delays.

**AI-assisted tests** (Playwright Test Agents, run with Claude Code)

Playwright ships three agents: a **planner** (explores the page and writes a plan), a **generator** (turns the plan into a test) and a **healer** (repairs a failing test). They were added with `npx playwright init-agents --loop=claude`; the definitions are in `.claude/agents/` and should be regenerated when Playwright is updated. Every output is reviewed by a person. What was learned on one feature, creating a Lead:

- **Seed test in the right folder.** The generated seed file was saved where no project looks, so it was never found. In `tests/logged-in/` it starts the agents with the saved session.
- **Plan reviewed first.** Of five proposed UI scenarios, two were chosen for the UI (one is automated so far), one belongs at the API level, and two were left out. The reasons are in `specs/create-lead.md`.
- **A passing test can still have a gap.** The generated test passed, but its clean-up read the record Id from the page address, so a test that failed right after Save left its Lead in the org. Clean-up now goes by name.
- **A healer can turn a run green without a fix.** Tried on a planted business-rule mismatch, the healer used by itself marked the whole test `test.fixme`: skipped, and the run passed. So: locator repairs go through normal review; a changed check, `fixme` or `skip` needs a person's decision and a defect number.
- **Limits per run:** one browser action at a time, a maximum number of runs, a practice org and made-up data only.

**Flaky tests: policy and demos**

A flaky test passes on some runs and fails on others with no code change. A suite people can't trust is worse than a smaller one they can, so the framework has a written policy, and each rule has a small demo on a made-up page (`tests/logged-out/`):

1. **Reproduce before guessing.** Run the test many times in one run (`--repeat-each=20`) under the conditions where it failed (whole suite, same workers). One green re-run proves nothing. Time-box the investigation; if it can't be reproduced, log it as an open finding and watch for it.
2. **Retries are a safety net, not a fix.** CI retries a failed test twice and records a trace on the first retry, so every flaky failure leaves evidence. But a retry that passes still counts as green (`retry-demo.spec.ts`: 6 copies of a staged flaky check ended *5 flaky, 1 passed*: a green run).
3. **Flaky fails the build on CI** (`failOnFlakyTests: !!process.env.CI` in `playwright.config.ts`). Checked by running as CI locally (`CI=1`): the same kind of run went from green to red with no test actually failing.
4. **Fix the cause.** Usually a wait that is too short or data the test doesn't own. The demo's fix was to wait for the real event instead of a 1-second limit. A test that goes green suspiciously fast is checked too: a missing `()` on an assertion made one check do nothing.
5. **Quarantine only with a defect and a deadline** (`quarantine-demo.spec.ts`). A known product bug: `test.fail` (the test still runs, and turns red when the bug is fixed, as a reminder). A test that can't run at all: `test.fixme`. Every quarantined test carries an `issue` annotation with the defect ID, and stays quarantined at most **two weeks**, then it is fixed or deleted (the deletion recorded on the defect).

Related tools, also demoed:
- **`test.step`** groups a test into business steps, so the report reads "Create Account → Create Opportunity for that Account" instead of 15 bare clicks (`opportunity.spec.ts`).
- **Soft assertions** (`expect.soft`) list every wrong field on a record in one run; the test still fails (`soft-assert-demo.spec.ts`).
- **`expect.poll`** waits for a value that isn't on the page, like an order status read through an API (`poll-demo.spec.ts`); **`toPass`** repeats a block of steps, like clicking Refresh until a background status updates (`topass-demo.spec.ts`). Both replace fixed sleeps.

**Folder structure**

```
pages/            page objects: one class per screen (locators + actions, no assertions)
specs/            test plans in plain English, reviewed before code is written
.claude/agents/   Playwright's planner, generator and healer definitions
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
- **No org details in the code.** The org address and CLI alias come from a git-ignored `.env` file (see `.env.example`); tests use paths only (`page.goto('/lightning/page/home')`), so the same tests can run against Dev or UAT by changing configuration (run against the Dev org only so far; switching to a UAT org is on the roadmap).

**Documentation that can't drift** (`tools/check-comments.mjs`)

- Every file opens with a header and a *HOW IT'S LINKED* block (what uses it, what it calls). A script checks, before every commit and on every PR, that each file's block names every file that imports it, that exported functions say who calls them, and that no stale notes ("is next") or exercise leftovers remain. Comment quality is still reviewed by a person; the structure and links are checked by the machine.

**Parallel runs and sharding**

- **Workers** run tests side by side on one machine (`fullyParallel: true`). Measured on the logged-in tests: 1 worker 1.0 min → default 5 workers 28.7 s. The floor is the login plus the slowest single test (~25 s here), so the next lever is shortening slow tests (API set-up), not adding workers.
- **On CI, 1 worker:** a small machine, and every extra worker is one more user on the same Salesforce org at once (record locks, API calls, slower Lightning pages).
- **Sharding** splits the suite across machines (`--shard=1/2`, `--shard=2/2`); each shard logs in for itself, and `npx playwright merge-reports` joins their blob reports into one HTML report. Tried locally; worth it only for a long suite, because every shard repeats the set-up.
- **Serial mode** (`test.describe.configure({ mode: 'serial' })`) only for a genuinely ordered journey: after a failure the rest of the group is reported "did not run" (`serial-demo.spec.ts`). The default is independent tests with their own data.

**Running and evidence**

- A GitHub Actions workflow runs on every pull request. **For now CI runs the `logged-out` project only**, because the CI machine has no Salesforce login yet; logged-in tests are run locally before each PR. CI authentication is on the roadmap.
- **CI runs as two shards on two machines at the same time** (a GitHub Actions matrix), and a merge job combines their blob reports into **one HTML report** for people and **one JUnit XML file** for test-management tools (Zephyr, Xray, GitLab).
- **Evidence is kept even when tests fail.** A CI machine is deleted when its job ends, so the report (with traces and screenshots) and the JUnit file are uploaded as artifacts (`playwright-report`, `junit-results`, kept 14 days). Upload steps and the merge job carry `if: ${{ !cancelled() }}`, because CI otherwise skips everything after a failure, which is when the evidence is needed. Checked with a test broken on purpose: before the change the run kept only its log; after it, the downloaded report showed the expected and actual heading.
- Screenshots and a page snapshot on failure; a trace is recorded on the first retry (locally, run with `--trace on`).
- On CI a failed test is retried twice, and the run fails if any test was flaky (see *Flaky tests* above).

## How to run

Requires Node.js 22 or later. For the logged-in tests you also need the Salesforce CLI (`sf`) authorised to a Developer org.

```bash
npm ci                          # install the exact locked versions
npx playwright install          # first time only: download the browsers
cp .env.example .env            # then put your own org address and CLI alias in .env
npx playwright test             # run everything (setup logs in first)
npx playwright test --project=logged-out   # only the tests that need no login (what CI runs)
npm run report                  # open the HTML report (results/junit.xml is written too)
gh run download <run id> -n playwright-report -D ~/Downloads/ci-report   # a CI run's report
npx playwright show-report ~/Downloads/ci-report
```

## Roadmap

- [x] Project set-up and first tests
- [x] Lightning locators and shadow DOM
- [ ] Auto-waiting and web-first assertions: demo done; real Lightning spinners next, now that tests can log in
- [ ] Login once per persona with saved sessions: admin persona done (setup project + CLI login link); more personas next
- [x] Page Object Model: `LoginPage`, `AccountPage`, `OpportunityPage`, `LeadPage`
- [x] Framework structure, fixtures, API test data: fixtures for all page objects, folder-based structure, REST API test data with clean-up in a fixture, negative API tests
- [ ] More records through the API (Opportunity test still creates its Account through the UI); a separate browser-less `api` project
- [x] First end-to-end test: Account → Opportunity, with a lookup and a picklist
- [x] Flaky-test policy: retries with traces, flaky fails the build on CI, quarantine with a defect and a two-week limit, `test.step`, soft assertions, `expect.poll` and `toPass`
- [x] Parallel runs and sharding: workers measured, `fullyParallel`, serial mode, two shards merged into one report (locally)
- [x] Reporting in CI: HTML report + traces and JUnit XML kept as artifacts even on failure; two shards on CI merged into one report
- [x] AI-assisted tests: planner, generator and healer agents tried on one feature, with review rules
- [ ] Lead form: the "empty form is blocked" scenario from the plan; a rule in the agent set-up that business checks stay red
- [ ] CI logs in to Salesforce, so logged-in tests run on every PR
- [ ] Run the same suite against a second (UAT) org by switching `.env` only

## Security

- Org settings live in a local `.env` file (and in CI secrets later), which `.gitignore` excludes; `.env.example` lists the variable names only. No secrets, usernames or org IDs are committed.
- The saved session (`playwright/.auth/`) holds live session cookies, so it is git-ignored and treated as a secret.
- The CLI login link contains a session ID, so the setup step never prints it. When CI starts logging in, its logs and error messages must be checked so a session ID can't leak there.
- All test data is synthetic.
