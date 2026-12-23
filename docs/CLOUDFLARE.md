# Deploying to Cloudflare

The live site runs on Cloudflare Workers as static files. There is no server and no Worker script: every page is built in advance, and the CMS and the AI Copilot are off.

| File | What it does |
|---|---|
| `scripts/build-cloudflare.mjs` | Production build. Also writes `_headers` (security headers, caching) and `_redirects` (from Keystatic) into `dist/client`. |
| `wrangler.jsonc` | Worker name, the folder to upload, the 404 page. |

```bash
npm run build:cloudflare     # build only
npm run preview:cloudflare   # serve that build in Cloudflare's local runtime, http://localhost:8787. Restart it after every build
npm run deploy:cloudflare    # build and upload
```

The build script always sets `SITE_ENV=production`, `ENABLE_AI_COPILOT=false` and `SITE_URL=https://optimize-coaching.nl`, so no settings are needed in Cloudflare. Only add `PUBLIC_GA_ID`, `PUBLIC_COOKIEYES_ID` or `PUBLIC_GSC_VERIFICATION` when they are used. They are read during the build.

## 1. Test address

1. Sign in: `npx wrangler@4.177.0 login`. Check the account with `npx wrangler@4.177.0 whoami`.
2. Run `npm run deploy:cloudflare`. The site appears at `https://optimize-coaching.<account>.workers.dev`.

That address is public, but `_headers` keeps it out of Google. The current website is not affected.

## 2. Automatic deploys from Git (optional)

> **Give the project its own repository first.** It was started from the agency's `starter-astro-keystatic` repository, and that remote has been removed. Create a new, private repository for this client and add it with `git remote add origin <url>`.

In Cloudflare: **Workers & Pages → Create → Import a repository**. Then under **Settings → Build**:

| Setting | Value |
|---|---|
| Production branch | `master` |
| Build command | `npm run build:cloudflare` |
| Deploy command | `npx wrangler@4.177.0 deploy` |

Cloudflare reads the Node version from `.nvmrc`.

## 3. Moving the domain

> **Do the email steps first.** On 23 December 2026 the domain's mail record (MX) pointed to `optimize-coaching.nl` itself, the same server as the website (`198.175.150.9`, NameHero). Once that name points to Cloudflare, mail to `info@optimize-coaching.nl` no longer arrives.

1. Add `optimize-coaching.nl` to Cloudflare and let it import the DNS records. Compare them with the DNS zone at NameHero: the import can miss records.
2. Fix the email records in Cloudflare, before changing the nameservers:

   | Type | Name | Value | Proxy |
   |---|---|---|---|
   | A | `mail` | `198.175.150.9` (replaces the CNAME to `optimize-coaching.nl`) | DNS only |
   | MX | `optimize-coaching.nl` | `mail.optimize-coaching.nl`, priority 0 (replaces `optimize-coaching.nl`) | |
   | A | `webmail`, `cpanel`, `autodiscover` | `198.175.150.9` | DNS only |
   | A | `ftp` | `198.175.150.9` (replaces the CNAME) | DNS only |
   | TXT | `optimize-coaching.nl` | the existing SPF record, unchanged | |
   | TXT | `default._domainkey` | the existing DKIM record, unchanged | |

3. Change the nameservers at the domain registrar to the two Cloudflare gives you. Wait until the zone is active. The old website still works at this point, because the A record hasn't changed.
4. Send a test email to `info@optimize-coaching.nl` and reply to it. Continue only when both arrive.
5. Delete the A record of `optimize-coaching.nl`, turn on the `routes` line in `wrangler.jsonc` and run `npm run deploy:cloudflare`. Cloudflare creates the new record and the certificate. To go back, remove the custom domain and restore the A record.
6. `www`: `_redirects` can't redirect between domains. Give `www` a proxied record and add a Redirect Rule from `www.optimize-coaching.nl` to `https://optimize-coaching.nl` (301, keep the path).
7. Send a second test email.

Keep the NameHero hosting: the mailbox is on it.

## 4. After launch

- Open the home page, a package and the contact form, and one old URL such as `/trainingsschemas`.
- Submit `https://optimize-coaching.nl/sitemap-index.xml` in Search Console. See [`SEO.md`](SEO.md#5-launch-checklist).
- Leave **Rocket Loader** and automatic **Web Analytics** off. Both add scripts that the site's security policy (CSP) blocks.

## Editing content

`/keystatic` returns 404 on Cloudflare. Edit with `npm run dev` and `/keystatic`, commit, then deploy (or push, with step 2).

Editing online needs a separate staging site on a Node host, with Keystatic in GitHub mode ([`AGENCY_STANDARDS.md`](AGENCY_STANDARDS.md#2-team-git--branching-strategy)). The AI Copilot saves to disk, so it can't run on Cloudflare.

`npm run build` and `npm run preview` still use the Node server.
