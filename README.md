# Agency Standardization Framework: Astro + Keystatic + AI Copilot

A production-grade, standardized digital agency framework built with **Astro 7**, **Keystatic CMS**, **Tailwind CSS v4**, and an **AI Copilot** powered by Google Gemini or Anthropic Claude.

Engineered for rapid client delivery, zero database maintenance, drag-and-drop CMS management, and instant prompt-driven content and layout adaptation.

---

## Agency Documentation Index

| Guide | Description |
|---|---|
| [**AGENCY_STANDARDS.md**](docs/AGENCY_STANDARDS.md) | SOP for 30+ developers: Git branching, staging vs. production, client handoff, and multi-page rules. |
| [**START_FROM_SCRATCH.md**](docs/START_FROM_SCRATCH.md) | How to wipe the demo and build a new client project from scratch (`npm run reset:blank`). |
| [**GEMINI_PROMPTING_GUIDE.md**](docs/GEMINI_PROMPTING_GUIDE.md) | Comprehensive prompt reference, section schemas, and sample prompts for layouts and copywriting. |
| [**DESIGN.md**](DESIGN.md) | Design standard: tokens, type scale, atomic component structure, heading and accessibility rules. |
| [**docs/SEO.md**](docs/SEO.md) | SEO and GEO setup: sitemap, robots, JSON-LD, llms.txt, redirects, GA4 + CookieYes consent, Search Console. |
| [**docs/SECURITY.md**](docs/SECURITY.md) | Security: CMS gate on live sites, API hardening, Turnstile, security headers and CSP. |
| [**AGENTS.md**](AGENTS.md) | Rules for AI coding agents working in this repo. |

Full index: [`docs/README.md`](docs/README.md).

---

## All Scripts & Custom Commands

The default package manager is **npm** (`package-lock.json` is the committed lockfile). pnpm also works if you prefer it: `pnpm install` and `pnpm run <script>`. Its lockfile is git-ignored, so commit dependency changes through npm (`npm install <pkg>`) so `package-lock.json` stays the source of truth.

| Command | Purpose | Example / Notes |
|---|---|---|
| `npm run dev` | Starts local Astro dev server with hot reload | Runs on `http://localhost:4321` |
| `npm run build` | Builds the production bundle | Content pages are prerendered to static HTML; only `/api/*` and `/keystatic` run on the `@astrojs/node` server |
| `npm run check` | Type checks the project (`astro check`) | Run before every pull request; CI runs it with the build |
| `npm run hooks:install` | Turns on the gitleaks pre-commit secret scan | Once per clone; needs gitleaks installed (`docs/SECURITY.md`) |
| `npm run deploy:cloudflare` | Builds the live site and uploads it to Cloudflare | See [`docs/CLOUDFLARE.md`](docs/CLOUDFLARE.md) first |
| `npm run preview` | Previews the compiled production build locally | Tests the production build before deployment |
| `npm run make:section <name>` | **Scaffolds a new modular section** | Generates component + prints Keystatic, renderer & AI schemas |
| `npm run reset:blank` | **Wipes demo & resets to blank canvas** | Prepares clean boilerplate for a new client project |
| `npm run ai:prompt "<prompt>"` | Prompts the AI provider to modify content & layouts | `npm run ai:prompt "Move reviews above services"` |
| `npm run ai:status` | Validates the AI provider's key & model | Checks `.env` key and displays current active model |
| `npm run ai:list` | Lists all pages and their active sections | Quick terminal overview of content structure |

---

## Quick Start (For Developers)

### 1. Configure Local Environment
Copy `.env.example` to `.env` and add a key for the AI provider you use:
```bash
cp .env.example .env
```
```env
# Gemini (default). Free key from https://aistudio.google.com/app/apikey
AI_PROVIDER="gemini"
GEMINI_API_KEY="..."

# or Claude. Key from https://platform.claude.com/settings/keys
AI_PROVIDER="claude"
ANTHROPIC_API_KEY="..."
CLAUDE_MODEL="claude-opus-5-5"

ENABLE_AI_COPILOT="true" # Enable in-browser AI widget on dev/staging
```

Verify your setup:
```bash
npm run ai:status
```

### 2. Start Dev Server
```bash
npm run dev
```
Open:
* **Website**: [http://localhost:4321](http://localhost:4321)
* **Keystatic Admin**: [http://localhost:4321/keystatic](http://localhost:4321/keystatic)

---

## The Modular Section Engine

All pages are assembled from modular section blocks stored as JSON in `src/content/pages/*.json`.

### Available Standard Blocks:
* `hero`: Page title over a photo, with buttons and optional facts.
* `services`: Online coaching and personal training as two photo panels.
* `packages`: Packages with and without a meal plan, plus loose extras.
* `principles`: Checkerboard of photos and short texts.
* `features`: Photo next to a list.
* `results`: Before and after photos.
* `reviews`: Client reviews.
* `coach`: Portrait, bio and certificates.
* `gallery`: Team and client photos.
* `contact`: Contact details and the request form.
* `ctaBanner`: Closing section with contact details.
* `richText`: Long-form text.

Photos live in their own collection (**Photos** in Keystatic). A section picks a photo by name.

### Adding a New Custom Section:
Run the agency scaffolder:
```bash
npm run make:section faq
```
This automatically creates `src/components/sections/FaqSection.astro` and outputs the exact copy-paste snippets for:
1. `keystatic.config.ts` (CMS schema)
2. `src/components/SectionRenderer.astro` (Renderer switch case)
3. `src/lib/ai/prompt.ts` (AI Copilot prompt schema, shared by Gemini and Claude)

---

## AI Copilot & Unlimited Undo

### 1. In-Browser Floating Widget
When `ENABLE_AI_COPILOT="true"`, a floating Copilot bar appears on the bottom-right of the screen.
* Enter natural language instructions (e.g. *"Change hero layout to centered and make services stacked"*).
* Click **Prompt Gemini** / **Prompt Claude** &rarr; the page updates and hot-reloads within 1-2 seconds.
* **Unlimited Multi-Step Undo**: Every prompt snapshot is saved to disk in `src/content/pages/.history/`. The bar dynamically displays `↶ Undo (3)`, `↶ Undo (2)`, `↶ Undo (1)` allowing complete rollback step-by-step.

### 2. Terminal CLI
You can also prompt from your terminal:
```bash
npm run ai:prompt "Move reviews above services and shorten the hero text"
npm run ai:prompt -- --page=contact --provider=claude "Make the hero centered"
npm run ai:prompt -- --page=contact --undo     # same undo stack as the browser bar
```

### 3. Multi-Page Scoping
The AI Copilot automatically scopes to whichever page is being viewed via the `pageSlug` prop in `Layout.astro`:
```astro
<Layout title="About Us" pageSlug="about">
  <!-- Modifying or undoing in the AI bar targets about.json -->
</Layout>
```

---

## Staging vs. Production Architecture

```
   [ Developers ]                           [ Clients & PMs ]
         |                                          |
  Local / feature/*                         Staging Site (staging.client.com)
  npm run dev                               - Visual Keystatic CMS (/keystatic)
                                            - In-Browser AI Copilot
                                            - ENABLE_AI_COPILOT="true"
                                            - Commits content to 'staging' branch
                                                    |
                                                    v
                                        [ Pull Request / Approval ]
                                                    |
                                                    v
                                        Production (client.com)
                                        - Zero CMS / AI scripts loaded
                                        - ENABLE_AI_COPILOT="false"
                                        - Edge-fast & 100/100 Web Vitals
```

---

## Instructions for AI Coding Agents

See [`AGENTS.md`](AGENTS.md) — it is the single source of truth for agent rules.
