# Local Portfolio Assistant Knowledge Pack

The portfolio chatbot (**Ask Zuraif**) runs 100% locally in the browser with zero API keys or servers. It automatically indexes:
- `src/data/portfolio.ts` (`PROFILE`, `STACK_ROWS`, `EXPERIENCES`)
- Every `content/projects/<slug>/project.md`
- Curated answers, synonyms, comparisons, and role-fit profiles from **`content/assistant/knowledge.json`**

## Workflow with Gemini Neon

1. Generate the single context bundle:
   ```bash
   npm run assistant:export
   ```
   This writes `content/assistant/portfolio-source.md`.
2. Upload/paste `content/assistant/portfolio-source.md` into Gemini Neon along with the schema prompt.
3. Replace `content/assistant/knowledge.json` with the validated JSON output from Neon.
4. Rebuild (`npm run build`) — Vite bundles `knowledge.json` statically into `./dist` for GitHub Pages.

## Optional Future LLM Proxy

By default the assistant runs strictly on the local engine (`src/utils/assistantEngine.ts`). If you ever want to layer a Cloudflare Worker / Gemini API proxy later without modifying UI components, set `VITE_ASSISTANT_API_URL` in your build environment — `src/utils/assistantProvider.ts` will POST `{ question, history, contextChunks }` to that URL and automatically fall back to the local engine on failure or timeout.
