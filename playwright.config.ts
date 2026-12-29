// =============================================================================
// playwright.config.ts: the framework's settings file
// -----------------------------------------------------------------------------
// Playwright reads this file every time you run `npx playwright test`.
// It answers: where are the tests? how many run at once? what happens when one
// fails? and which GROUPS of tests (called "projects") exist?
// Think of it as the test plan's "approach" section, written as code.
//
// HOW IT'S LINKED
//   Reads:     .env (via dotenv): SF_BASE_URL → baseURL; SF_ORG_ALIAS is read
//              later by tests/auth.setup.ts.
//   Runs:      setup → tests/auth.setup.ts; logged-out → tests/logged-out/;
//              logged-in → tests/logged-in/ (after setup, with the key card).
//   Used by:   every `npx playwright test` run, locally and in CI
//              (.github/workflows/playwright.yml runs --project=logged-out
//              as 2 shards with --reporter=blob, which replaces the
//              `reporter` list below; its merge job builds HTML + JUnit).
//   baseURL is used by every goto() with a path (AccountPage, OpportunityPage,
//   LeadPage, home, seed and api-data specs); the key-card path must match the one auth.setup.ts writes.
// =============================================================================

// `defineConfig` = a helper that gives VS Code autocomplete for every setting.
// `devices` = Playwright's ready-made browser profiles (screen size, user agent...).
import { defineConfig, devices } from '@playwright/test';

// Read the git-ignored `.env` file, so values like the org URL live on this
// machine only and are never written into code that goes to GitHub.
// Node doesn't read `.env` by itself: the `dotenv` package reads each
// NAME=value line and puts it into `process.env` (Node's list of environment
// variables), so `process.env.SF_BASE_URL` works anywhere below.
// Proof it ran: the run starts with "injected env (2) from .env" (2 variables read).
import dotenv from 'dotenv';
// `path` = Node's built-in tool for building file paths safely.
import path from 'path';
// `__dirname` = the folder this config file is in, so `.env` is found next to
// it no matter which folder you run the command from.
dotenv.config({ path: path.resolve(__dirname, '.env') });

// The settings for every run (all options: https://playwright.dev/docs/test-configuration).
// `export default` = the one thing this file gives Playwright; defineConfig
// only adds type checking (VS Code warns about a mistyped option).
export default defineConfig({
  // Where the test files live. Playwright looks inside this folder only.
  testDir: './tests',

  // Run tests side by side (in parallel), even tests inside the same file.
  // Safe because every test gets its own fresh browser context (incognito window)
  // AND creates its own data with a unique name (utils/names.ts).
  // true  = workers share out single TESTS; false = whole FILES (a file's tests
  //         then run in order in one worker). Measured 14 Dec 2026: same time
  //         either way here (~27 s), because the slowest test is alone in its file.
  // A group that must run in order uses serial mode (serial-demo.spec.ts).
  fullyParallel: true,

  // `process.env.CI` is "true" on GitHub's machine and empty on your Mac.
  // `!!` turns it into a plain true/false.
  // On CI: fail the run if someone left `test.only` in a file
  // (test.only = "run just this one test"; handy locally, dangerous if pushed).
  forbidOnly: !!process.env.CI,

  // `condition ? A : B` means "if condition, use A, otherwise B".
  // On CI: a failed test is tried up to 2 more times. On your Mac: no retries,
  // so you see a failure straight away.
  retries: process.env.CI ? 2 : 0,

  // On CI: fail the whole run if any test was FLAKY (failed, then passed on a
  // retry). Without this, a flaky test still gives a green run, and nobody
  // opens the trace its retry recorded. Proven 12 Dec 2026 with CI=1 on
  // retry-demo.spec.ts: before → green with 1 flaky; after → red, with
  // "failedTests": [] (nothing truly failed, the flaky test turned it red).
  // `!!process.env.CI` = true on GitHub (the CI label is filled in), false on
  // your Mac (empty): like a checkbox formula NOT(ISBLANK(CI)).
  // The way back to green: fix the cause, or quarantine the test with
  // test.fail / test.fixme and a defect annotation (quarantine-demo.spec.ts).
  failOnFlakyTests: !!process.env.CI,

  // How many tests run at the same time ON ONE MACHINE (each "worker" is one
  // running process with its own browser).
  // On CI: 1 at a time: GitHub's free machine is small, and every extra worker
  // is one more user hitting the same Salesforce org at once (record locks,
  // API calls, slower pages → flaky). On your Mac: Playwright decides (half the
  // CPU cores). Measured 14 Dec 2026, logged-in tests: 1 worker 1.0 min,
  // default (5) 28.7 s. The floor = login + the slowest single test (~25 s);
  // no number of workers goes below it.
  // More machines = sharding: `--shard=1/2` on machine 1, `--shard=2/2` on
  // machine 2 (each runs its share), then `merge-reports` joins their blob
  // reports into one HTML report. Worth it only for a long suite: every shard
  // repeats the set-up (install, login). CI runs 2 shards of the logged-out
  // tests (see .github/workflows/playwright.yml), mainly to show the pattern.
  workers: process.env.CI ? 1 : undefined,

  // What Playwright writes after a run. A LIST = several reports from one run:
  //   ['html']  → playwright-report/, a web page for people investigating
  //               (open it with `npx playwright show-report`).
  //   ['junit', { outputFile: ... }] → results/junit.xml, the standard
  //               machine-readable results file that Zephyr, Xray and GitLab
  //               import (one <testcase> per test, <failure> in a failed one).
  // Each [ ] = one reporter: its name, then an optional { settings } object.
  // `--reporter=...` on the command line REPLACES this whole list and keeps
  // names only (no outputFile): `--reporter=list` prints one line per test;
  // CI's shards use `--reporter=blob`, and its merge job passes the JUnit file
  // path through the PLAYWRIGHT_JUNIT_OUTPUT_FILE environment variable.
  reporter: [
    // Reporter 1: the HTML report in playwright-report/ (for people).
    ['html'],
    // Reporter 2: JUnit XML, written to the file in `outputFile` (for tools).
    // Uploaded by CI as the `junit-results` artifact (via its merge job).
    ['junit', { outputFile: 'results/junit.xml' }],
  ],

  // Settings shared by EVERY project below (a project can add or override them).
  use: {
    // The org's address, read from `.env` (SF_BASE_URL=https://...force.com).
    // With it set, a test can write page.goto('/lightning/page/home') and
    // Playwright adds the address in front: "baseURL + /lightning/page/home".
    // Switch orgs (Dev → UAT) by changing `.env`, not the tests.
    // Same pattern as `retries` above reading `process.env.CI`.
    // Used by every goto() with a path: the Account, Opportunity and Lead page
    // objects, and the home, seed and api-data specs. Not by LoginPage.goto() (a full address).
    baseURL: process.env.SF_BASE_URL,

    // Record a trace (a replayable recording of the test) only when a failed
    // test is retried. Open one with `npx playwright show-trace <file>`.
    trace: 'on-first-retry',

    // Take a screenshot only when a test fails (evidence for the defect).
    screenshot: 'only-on-failure',
  },

  // ---------------------------------------------------------------------------
  // PROJECTS = groups of tests that START differently (logged in or not, which
  // browser, which persona). Picture an office: reception (no badge needed) and
  // the office floor (badge needed). Rule: split by how a test starts, never by
  // what it does.
  //   Run everything:          npx playwright test
  //   Run one group only:      npx playwright test --project=logged-out
  // ---------------------------------------------------------------------------
  projects: [
    // 1. The `setup` project = the badge printer.
    //    `testMatch` = which files this project runs: here, any file whose name
    //    ends in `.setup.ts` (that's tests/auth.setup.ts, the login step).
    //    In the regex, `.*` = "any characters" and `\.` = a real dot.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },

    // 2. The `logged-out` project = reception: tests that never log in.
    //    No key card and no `dependencies`, so these run even when login is broken.
    //    This is the only group CI runs for now (CI can't log in to Salesforce yet).
    {
      // The project's name: shown in reports and used by --project=logged-out.
      name: 'logged-out',
      // Every `.spec.ts` file inside tests/logged-out/ belongs here. The FOLDER
      // decides the project: a new test is included just by saving it there,
      // so nobody has to remember to add its name to this line.
      // (Before: a list of file names. A new file not on the list was skipped
      // silently, with no warning: a false green.)
      // In the regex: `\/` = a real slash, `.*` = any characters, `\.` = a real dot.
      testMatch: /logged-out\/.*\.spec\.ts/,
      // `...devices['Desktop Chrome']` copies all of Chrome's desktop settings in here.
      // The `...` ("spread") means "unpack everything from that object into this one".
      use: { ...devices['Desktop Chrome'] },
    },

    // 3. The `logged-in` project = the office floor: tests that need a session.
    {
      // Shown in reports; used by --project=logged-in.
      name: 'logged-in',
      // Every `.spec.ts` file inside tests/logged-in/ (same idea as above).
      testMatch: /logged-in\/.*\.spec\.ts/,
      // Browser settings for these tests: Chrome desktop, plus the key card.
      use: {
        // Chrome's desktop settings, copied in (the `...` spread, as above).
        ...devices['Desktop Chrome'],
        // Every test starts with the saved session.
        // `storageState` = the key card: a JSON file of logged-in cookies.
        // Each test's fresh browser loads it before the test's first line runs.
        // This path MUST match the one auth.setup.ts saves to, or every test
        // here fails with "file not found" while setup still shows green.
        storageState: 'playwright/.auth/admin.json',
      },
      // Don't start until 'setup' has passed.
      // `dependencies` = projects that must run and pass first. If `setup`
      // fails, these tests are skipped (no badge, no entry).
      dependencies: ['setup'],
    },

    // Below: Playwright's starter examples for other browsers and phones,
    // switched off (commented out). Not part of our framework yet.
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  // Starter example, not used: starts a local web app before testing.
  // We test Salesforce, which is already running in the cloud.
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
