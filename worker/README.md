# Cloudflare Worker Setup (5 Minutes, \$0)

This zero-dependency Worker keeps your `GEMINI_API_KEY` hidden off GitHub Pages, locks CORS to `zuraif.github.io`, rate-limits per IP, and answers strictly from your portfolio context.

If the Worker is unset, offline, or rate-limited, the site **automatically falls back** to your instant local engine (`src/utils/assistantEngine.ts`).

---

## Option A — Fastest: Cloudflare Dashboard (No CLI needed)

1. **Get a free Gemini API key**
   - Go to [Google AI Studio](https://aistudio.google.com/apikey) → **Create API key** → copy it.
2. **Create the Worker**
   - Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Create Worker**.
   - Name it `zuraif-portfolio-assistant` → **Deploy**.
   - Click **Edit code**, replace everything with the contents of [`worker/src/index.js`](./src/index.js), and click **Deploy**.
3. **Add your secret key**
   - Inside your Worker → **Settings** → **Variables and Secrets** → **Add**:
     - Type: **Secret**
     - Name: `GEMINI_API_KEY`
     - Value: *(paste your Gemini key)*
   - *(Optional)* Add plain **Text** variable `GEMINI_MODEL` (default is `gemini-3.5-flash-lite`) or `ALLOWED_ORIGINS` if you use a custom domain.
4. **Verify health**
   - Open your Worker URL (`https://zuraif-portfolio-assistant.<your-subdomain>.workers.dev/`) in a browser — you should see `{"ok":true,"service":"zuraif-portfolio-assistant",...}`.
5. **Connect it to GitHub Pages**
   - In GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **Variables** tab → **New repository variable**:
     - Name: `VITE_ASSISTANT_API_URL`
     - Value: `https://zuraif-portfolio-assistant.<your-subdomain>.workers.dev`
   - Re-run the `Deploy Portfolio to GitHub Pages` workflow (or push to `main`).

For local dev testing, create a git-ignored `.env.local` in the repo root:
```env
VITE_ASSISTANT_API_URL=https://zuraif-portfolio-assistant.<your-subdomain>.workers.dev
```

---

## Option B — CLI Deploy (Wrangler)

```bash
cd worker
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```
