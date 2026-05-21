# Your Growth Sparring Partner

A retrieval-augmented sparring partner for B2B marketing teams, grounded in **300+ episodes** of [Lenny Rachitsky's podcast](https://www.youtube.com/@LennysPodcast) — interviews with CMOs, growth leads, demand-gen heads, and GTM operators from Stripe, Notion, Shopify, Linear, Anthropic, OpenAI, Figma and more.

Ask anything about positioning, demand gen, brand, pricing, GTM org structure, sales/marketing alignment, category creation, launches. Every claim in the answer is cited with a clickable YouTube timestamp where it was actually said.

**Live demo**: https://growth-sparring-partner.vercel.app

## Why I built it

I wanted an outside-in lens for B2B marketing decisions — not generic "AI marketing assistant" output, but specific, attributable evidence from people who have actually shipped the work. The constraint is hard: the model can only synthesize what it has retrieved, and every claim has to be backed by a citation that I can verify in the original video. No hallucinated playbooks, no invented quotes.

It also doubled as a chance to build a clean RAG pipeline end-to-end: chunking by speaker turn, embedding with a strong open model, vector search with pgvector, streaming synthesis with citations. The [`/how-it-was-built`](https://growth-sparring-partner.vercel.app/how-it-was-built) page walks through it.

## Stack

- **Next.js 16** App Router · **React 19** · **Tailwind v4**
- **Vercel AI SDK v6** + **Anthropic SDK** — `claude-sonnet-4-6` for synthesis, streaming via SSE
- **Voyage AI** `voyage-3-large` (1024-dim embeddings)
- **Neon Postgres** + **pgvector** (HNSW index for cosine similarity)
- Source data: [`ChatPRD/lennys-podcast-transcripts`](https://github.com/ChatPRD/lennys-podcast-transcripts) — open transcripts repo

## Architecture

```
data/transcripts/  →  scripts/ingest.ts  →  Neon Postgres + pgvector
   (raw .md)         (chunk + embed)          │
                                              ▼
                              /api/ask  →  embed query
                                        →  top-K cosine retrieval
                                        →  Claude streams answer with [N] citations
                                        →  UI parses [N], renders source cards with YouTube links
```

Each chunk stores `(episode_slug, chunk_index, timestamp_seconds, speaker, text, embedding)`. Citations resolve to `youtube_url&t=Ns` so a click lands on the exact moment in the episode.

## Run it locally

You need three free-tier services:

1. **Neon Postgres** — https://console.neon.tech/signup → create project → copy **Pooled connection string** (ends in `?sslmode=require`)
2. **Voyage AI** — https://dash.voyageai.com → API Keys → create key (free tier: 200M tokens/month, ingest uses ~6M)
3. **Anthropic** — https://console.anthropic.com → API Keys

Then:

```bash
# 1. Clone the public transcripts source into data/transcripts/
git clone https://github.com/ChatPRD/lennys-podcast-transcripts.git data/transcripts

# 2. Install deps
npm install

# 3. Configure env
cp .env.example .env.local
# fill in DATABASE_URL, VOYAGE_API_KEY, ANTHROPIC_API_KEY

# 4. Initialize DB + ingest (~10-15 min for ~300 episodes)
npm run db:init
npm run ingest

# 5. Run
npm run dev   # http://localhost:3000
```

Ingestion is idempotent: episodes already in the DB are skipped. Useful flags:

- `npm run ingest:dry` — parse + chunk only, no embeddings or DB writes
- `npm run ingest -- --limit=5` — first 5 episodes only
- `npm run ingest -- --only=shreyas-doshi` — single episode by slug

## Project layout

```
app/
  page.tsx                  Ask UI + streaming + citation chips
  how-it-was-built/page.tsx Pipeline explainer
  api/ask/route.ts          Streaming RAG endpoint (NDJSON: sources → deltas)
  api/stats/route.ts        Dynamic episode/chunk/hours counters
  globals.css               Neobrutalist + Sky Blue palette
lib/
  embeddings.ts             Voyage REST client
  retrieval.ts              pgvector cosine search
  transcripts.ts            3-format transcript parser
  db.ts                     Postgres client (lazy proxy so build doesn't need DB)
scripts/
  init-db.ts                Creates extensions, tables, HNSW index
  ingest.ts                 Parse → chunk → embed → upsert
data/
  transcripts/              ← clone ChatPRD/lennys-podcast-transcripts here
```

## Design notes

- **Citations are non-negotiable.** The system prompt enforces `[N]` markers for every substantive claim. Sources block uses prompt caching via `cache_control: ephemeral` so repeat questions touching similar topics are cheap.
- **Speaker-turn chunking** keeps semantic units intact and gives a precise timestamp to cite back to — far better than naive sliding-window splits.
- **Neobrutalist UI** because the answers feel more credible when they look like documents, not chat bubbles. Hard 3px borders, hard `6px 6px 0 #000` shadows.
- **Lazy DB proxy** in `lib/db.ts` so `next build` works without `DATABASE_URL` set — useful for CI and Vercel preview deploys.

## Credits

- **[Lenny Rachitsky](https://www.youtube.com/@LennysPodcast)** — the actual source material
- **[ChatPRD](https://github.com/ChatPRD/lennys-podcast-transcripts)** — open transcripts repo, kept up to date

## License

MIT — see [LICENSE](LICENSE).
