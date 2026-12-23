# Gemini AI Prompting & Layout Customization Guide

This project is standardized with **Astro 7**, **Keystatic CMS**, and **Google Gemini AI**.
All page content, section order, and layout styles are stored as structured JSON blocks in `src/content/pages/`. This makes it trivial to prompt Gemini to alter content, switch layouts, reorder section positions, or generate entirely new client landing pages.

---

## 1. Setting Up Your Gemini API Key

Open `.env` in the root of the project:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY_HERE"
GEMINI_MODEL="gemini-2.5-flash"
```

1. Get your free API key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Paste it in place of `YOUR_GEMINI_API_KEY_HERE`.
3. Verify your connection anytime with:
   ```bash
   npm run ai:status
   ```

---

## 2. Three Ways to Prompt and Edit

### Method A: Terminal CLI Copilot (Fastest)

Run `npm run ai:prompt` with your natural language instruction:

```bash
# Reorder section positions
npm run ai:prompt "Move the reviews section immediately after the hero, and put results before packages"

# Change component layout and styling
npm run ai:prompt "Shorten the hero subtitle and rename the first button"

# Rewrite copy for a specific client niche
npm run ai:prompt "Rewrite the services section for people who train for the first time"

# Create a brand new page from scratch
node scripts/ai-assistant.mjs --new="bedrijfsfitness" --title="Bedrijfsfitness" "A page about coaching for companies with a hero, features and a closing section"
```

### Method B: In-Browser Floating AI Copilot

When running `npm run dev`, look at the bottom-right corner of your browser:
1. The **Gemini AI Copilot** floating bar shows whether your key is active.
2. Click any of the preset buttons (*"Shorter Intro"*, *"Reviews Higher"*, *"Results Higher"*) or type your own custom instruction.
3. Click **Prompt Gemini** (or **Prompt Claude**) — the backend API (`/api/ai/prompt`) updates the Keystatic JSON files and automatically refreshes your browser to show the new layout.

### Method C: Keystatic Visual CMS

Open `http://localhost:4321/keystatic` in your browser:
- **Visual Drag & Drop**: Grab section handles to reorder blocks effortlessly.
- **Form Controls**: Edit text, prices and package lists, pick photos, turn a photo to color.
- **Zero Database**: Every change commits directly to your local JSON files.

---

## 3. Supported Section Blocks & Layout Options

Every page is composed of blocks in `sections: [...]`. Gemini knows this schema and can manipulate any of these:

| Identifier | What it shows |
|---|---|
| `hero` | Page title over a photo, buttons, facts |
| `services` | Two photo panels |
| `packages` | Packages with and without a meal plan, extras |
| `principles` | Checkerboard of photos and texts |
| `features` | Photo and list |
| `results` | Before and after photos |
| `reviews` | Client reviews |
| `coach` | Portrait, bio, certificates |
| `gallery` | Photos of the team and clients |
| `contact` | Contact details and form |
| `ctaBanner` | Closing section |
| `richText` | Long text |

The exact fields are in `src/lib/ai/prompt.ts`, which is also what the AI receives.

---

## 4. Example Prompts You Can Copy & Paste

- *"Move reviews directly under the hero."*
- *"Put the packages with a meal plan first."*
- *"Shorten the text of the coach section to two sentences."*
- *"Place a richText section after the hero that explains how the intake works."*

Check prices and claims after every prompt. The AI is told not to invent them, but it can still get them wrong.

---

## 5. File Architecture

```
astro-keystatic/
├── .env                         <-- Put your GEMINI_API_KEY here
├── .env.example                 <-- Committed placeholder reference
├── keystatic.config.ts          <-- Keystatic schema (collections & singletons)
├── scripts/
│   └── ai-assistant.mjs         <-- CLI tool for prompting the AI Copilot
├── src/
│   ├── components/
│   │   ├── AiAssistantBar.astro <-- Floating in-browser prompt widget
│   │   ├── Header.astro         <-- Navigation with Keystatic quick-link
│   │   ├── Footer.astro
│   │   ├── SectionRenderer.astro<-- Dynamic block renderer
│   │   └── sections/            <-- Individual section components
│   │       ├── HeroSection.astro
│   │       ├── ServicesSection.astro
│   │       ├── FeaturesSection.astro
│   │       ├── PackagesSection.astro
│   │       ├── … (one file per block in section 3)
│   │       ├── CtaSection.astro
│   │       └── RichTextSection.astro
│   ├── content/
│   │   ├── pages/               <-- Structured JSON page content
│   │   │   └── home.json
│   │   └── settings/            <-- Site & navigation singletons
│   │       ├── navigation.json
│   │       └── site.json
│   ├── lib/
│   │   ├── ai/                  <-- Provider layer (gemini.ts, claude.ts) + shared prompt.ts
│   │   └── keystatic.ts         <-- Type-safe Keystatic reader helpers
│   └── pages/
│       ├── index.astro          <-- Renders home page blocks
│       ├── [...slug].astro      <-- Dynamic pages
│       ├── 404.astro
│       └── api/
│           └── gemini/
│               └── prompt.ts    <-- API route for AI modifications
├── docs/                       <-- All long-form docs (index: docs/README.md)
├── AGENTS.md                   <-- AI agent rules
└── README.md
```
