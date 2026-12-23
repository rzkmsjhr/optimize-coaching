/**
 * Production build for Cloudflare: `npm run build:cloudflare`. Full guide: docs/CLOUDFLARE.md.
 *
 * The live site is prerendered, so Cloudflare only serves the files in dist/client.
 * Two things the Node server normally does are written as files there instead:
 *   _headers     the security headers from dist/_headers.json, and long caching for /_astro
 *   _redirects   the rules from src/content/settings/redirects.json
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const PRODUCTION_URL = 'https://optimize-coaching.nl';
// Limits: developers.cloudflare.com/workers/static-assets/headers and /redirects
const MAX_HEADER_LINE = 2000;
const MAX_REDIRECT_LINE = 1000;

const root = new URL('../', import.meta.url);
const client = new URL('dist/client/', root);

function fail(message) {
  console.error(`[cloudflare] ${message}`);
  process.exit(1);
}

// The Copilot and the CMS write to disk, which Cloudflare doesn't have. They stay off here,
// whatever .env says. A leftover "staging" would also hide the live site from Google.
const env = {
  ...process.env,
  ENABLE_AI_COPILOT: 'false',
  SITE_ENV: 'production',
  SITE_URL: process.env.SITE_URL?.trim() || PRODUCTION_URL,
};
const astro = fileURLToPath(new URL('node_modules/astro/bin/astro.mjs', root));
const build = spawnSync(process.execPath, [astro, 'build'], { cwd: fileURLToPath(root), env, stdio: 'inherit' });
if (build.status !== 0) fail('The Astro build failed.');

for (const file of ['index.html', '404.html', 'sitemap-index.xml']) {
  if (!fs.existsSync(new URL(file, client))) fail(`dist/client/${file} is missing, so this build can't be deployed as static files.`);
}

// Headers: every page has the same set, so one rule covers the site.
const pages = JSON.parse(fs.readFileSync(new URL('dist/_headers.json', root), 'utf8'));
const shared = JSON.stringify(pages[0]?.headers);
if (!shared || pages.some((page) => JSON.stringify(page.headers) !== shared)) {
  fail('Pages have different security headers. Write one _headers rule per page in scripts/build-cloudflare.mjs.');
}
const headerLines = [
  '/*',
  ...pages[0].headers.map(({ key, value }) => `  ${key}: ${value}`),
  '',
  '# File names (and the ?v= on CSS) change with the content.',
  '/_astro/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '# Only the real domain belongs in Google.',
  'https://:version.:subdomain.workers.dev/*',
  '  X-Robots-Tag: noindex',
];
const longHeader = headerLines.find((line) => line.length > MAX_HEADER_LINE);
if (longHeader) fail(`A header is longer than Cloudflare's ${MAX_HEADER_LINE} characters: ${longHeader.slice(0, 60)}…`);
fs.writeFileSync(new URL('_headers', client), headerLines.join('\n') + '\n');

// Redirects: same checks as loadRedirects() in astro.config.mjs. Cloudflare matches the
// path exactly, so each rule is written with and without a trailing slash.
const redirectsFile = new URL('src/content/settings/redirects.json', root);
const rules = fs.existsSync(redirectsFile) ? (JSON.parse(fs.readFileSync(redirectsFile, 'utf8')).rules ?? []) : [];
const redirects = new Map();
for (const rule of rules) {
  const from = rule.from?.trim();
  const to = rule.to?.trim();
  if (!from?.startsWith('/') || !to || from === to) continue; // astro.config.mjs already warned
  if (/\s/.test(from + to)) fail(`This redirect contains a space: ${from} to ${to}`);
  const bare = from.replace(/\/+$/, '');
  for (const source of bare ? [bare, `${bare}/`] : ['/']) {
    if (source === to) continue;
    const line = `${source} ${to} ${rule.permanent === false ? 302 : 301}`;
    if (line.length > MAX_REDIRECT_LINE) fail(`This redirect is too long for Cloudflare: ${from}`);
    if (!redirects.has(source)) redirects.set(source, line);
  }
}
fs.writeFileSync(new URL('_redirects', client), [...redirects.values(), ''].join('\n'));

console.log(`[cloudflare] Ready in dist/client for ${env.SITE_URL}: ${pages.length} pages, ${redirects.size} redirect lines.`);
