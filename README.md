# Alquila360 — Netlify Deploy

Prototype rental-market research tool for Santo Domingo (illustrative demo data),
with a working AI chat tab powered by a Netlify Function.

## Deploy in 3 steps

1. **Push this folder to a GitHub repo.**
   ```
   git init
   git add .
   git commit -m "Alquila360 prototype"
   git branch -M main
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **On Netlify:** "Add new site" → "Import an existing project" → connect the repo.
   Netlify reads `netlify.toml` automatically:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`

3. **Set your API key** (required for the "Ask the AI" chat tab):
   Site configuration → Environment variables → Add variable
   - Key: `ANTHROPIC_API_KEY`
   - Value: your key from https://console.anthropic.com
   Then trigger a redeploy.

## Local development

```
npm install
npm run dev
```

The chat tab won't work locally unless you also run `netlify dev` (from the
Netlify CLI: `npm install -g netlify-cli`), which serves the function alongside
Vite and picks up `ANTHROPIC_API_KEY` from a local `.env` file (`.env` is
git-ignored — never commit your key).

## What's real vs. demo

- The search/filter UI, market statistics, map, estimate, and investment
  calculator run on a seeded illustrative dataset (deterministic per address,
  not live-scraped).
- The AI chat tab makes a real call to the Claude API through the
  `netlify/functions/chat.js` proxy, reasoning only over the currently
  filtered demo dataset.
- Live scraping, a persistent listings database, and payments are not
  included — see the in-app disclaimers for what a production backend would
  need to add.
