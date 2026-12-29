// =============================================================================
// check-comments.mjs: fails if the framework's comments drift from the code
// -----------------------------------------------------------------------------
// Problem it solves: every file explains itself in a header with a
// "HOW IT'S LINKED" block (who uses it, what it calls). When a new file starts
// importing an old one, it is easy to forget to update the OLD file's block,
// and comments like "clean-up is next" stay behind after the work is done.
// A reviewer can miss that; a script can't. (Real case, 12 Dec 2026: a new
// fixture and new tests imported utils/names.ts and utils/salesforceApi.ts, and
// neither file's "Used by" was updated.)
//
// What it checks, for every .ts file in pages/, fixtures/, utils/, tests/ and
// playwright.config.ts:
//   1. HEADER   the file starts with a `// ====` header that contains
//               "HOW IT'S LINKED".
//   2. LINKAGE  for every local import (`from './x'` or `'../x'`), file x's
//               header names the importing file (its file name is enough).
//   3. CALLED BY every `export function` / `export async function` has a
//               comment above it that contains "Called by".
//   4. LEFTOVERS no teaching scaffolding left in: `___`, `// gap 1`,
//               "work in progress", "you fill the".
//   5. STALE    no status words that go out of date ("is next", "next on the
//               roadmap", "not yet", "coming soon", "TODO"), unless the line
//               ends with the marker [open] to say "still true, on purpose".
//
// What it can NOT check: whether a comment explains things WELL. That is still
// a human review.
//
// HOW IT'S LINKED
//   Run by:    .githooks/pre-commit (before every commit; `npm ci` / `npm install`
//              switches the hooks on through the "prepare" script in
//              package.json), .github/workflows/playwright.yml (every PR), and
//              by hand: `npm run check:comments`.
//   Reads:     the .ts files listed above. Writes nothing.
//   Exit code: 0 = all good; 1 = problems found (the commit / CI step fails).
// =============================================================================

// Node's built-in file and path tools (no packages to install).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, basename, resolve, relative } from 'node:path';

// The repo root = the folder above tools/.
const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
// The folders whose .ts files are checked.
const folders = ['pages', 'fixtures', 'utils', 'tests'];

// Collect every .ts file under a folder (including sub-folders).
function tsFiles(dir) {
    if (!existsSync(dir)) return [];
    return readdirSync(dir).flatMap((name) => {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) return tsFiles(full);
        return full.endsWith('.ts') ? [full] : [];
    });
}

// Every file to check: the four folders plus the config file.
const files = [...folders.flatMap((f) => tsFiles(join(root, f))), join(root, 'playwright.config.ts')]
    .filter((f) => existsSync(f));

// The header = the comment lines at the very top of the file.
function header(text) {
    const lines = text.split('\n');
    const out = [];
    for (const line of lines) {
        if (line.trim().startsWith('//') || line.trim() === '') out.push(line);
        else break;
    }
    return out.join('\n');
}

// Every problem found is added here and printed together at the end.
const problems = [];
// A short path for messages, e.g. pages/LeadPage.ts.
const rel = (f) => relative(root, f);
// Each file's text, read once and looked up by its path.
const texts = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]));

// Run the five checks on every file.
for (const [file, text] of texts) {
    const head = header(text);
    const lines = text.split('\n');

    // 1. HEADER
    if (!head.trimStart().startsWith('// ====') || !head.includes("HOW IT'S LINKED")) {
        problems.push(`${rel(file)}: HEADER missing a "// ====" header with a HOW IT'S LINKED block`);
    }

    // 2. LINKAGE: each local import's target must name this file in its header.
    for (const m of text.matchAll(/from\s+'(\.{1,2}\/[^']+)'/g)) {
        let target = resolve(dirname(file), m[1]);
        if (!target.endsWith('.ts')) target += '.ts';
        if (!texts.has(target)) continue; // not a checked file (e.g. outside the folders)
        if (!header(texts.get(target)).includes(basename(file))) {
            problems.push(`${rel(target)}: LINKAGE its HOW IT'S LINKED block doesn't mention ${rel(file)}, which imports it`);
        }
    }

    // Checks 3 to 5 look at one line at a time.
    lines.forEach((line, i) => {
        const where = `${rel(file)}:${i + 1}`;

        // 3. CALLED BY: look at the comment lines directly above an exported function.
        if (/^export (async )?function /.test(line)) {
            let j = i - 1;
            const above = [];
            while (j >= 0 && lines[j].trim().startsWith('//')) above.push(lines[j--]);
            if (!above.join('\n').includes('Called by')) {
                problems.push(`${where}: CALLED BY no "Called by" comment above this exported function`);
            }
        }

        // 4. LEFTOVERS (anywhere in the file).
        if (/___|\/\/\s*gaps?\s*\d|work in progress|you fill the/i.test(line)) {
            problems.push(`${where}: LEFTOVER teaching scaffolding: ${line.trim()}`);
        }

        // 5. STALE status words in comments, unless marked [open].
        if (line.trim().startsWith('//') && /\b(is next|next on the roadmap|not yet|coming soon|TODO)\b/i.test(line)
            && !line.includes('[open]')) {
            problems.push(`${where}: STALE status words (fix, or end the line with [open] if still true): ${line.trim()}`);
        }
    });
}

// Any problem: print the list and exit with 1, so the commit or CI step fails.
if (problems.length) {
    console.error(`check-comments: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join('\n'));
    process.exit(1);
}
console.log(`check-comments: clean (${files.length} files)`);
