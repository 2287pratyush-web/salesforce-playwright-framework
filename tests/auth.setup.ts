import { test as setup, expect } from '@playwright/test';
import { execSync } from 'node:child_process';

const authFile = 'playwright/.auth/admin.json';

setup('log in as admin', async ({ page }) => {
    // 1. ask the CLI for a one-time login link — NEVER console.log this
    const output = execSync('sf org open --url-only --path lightning/page/home --target-org AFDevOrg1 --json', { env: { ...process.env, FORCE_COLOR: '0' } }).toString();
    const loginUrl = JSON.parse(output).result.url;

    // 2. go to loginUrl
    await page.goto(loginUrl);
    // 3. assert you landed on Home (same check as home.spec.ts)
    await expect(page).toHaveURL(/lightning\/page\/home/, { timeout: 15_000 });
    // 4. save the session to authFile
    await page.context().storageState({ path: authFile });
});