# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

# Project: Your Growth Sparring Partner

RAG over Lenny Rachitsky's podcast transcripts (`data/transcripts/`, sourced from `ChatPRD/lennys-podcast-transcripts`) for B2B marketing teams.

- Embeddings: Voyage AI `voyage-3-large` (1024 dims by default; we use 1024)
- Vector store: Neon Postgres + pgvector
- LLM: Claude Sonnet 4.6 via Anthropic SDK (through AI SDK v6 `@ai-sdk/anthropic`)
- Chunking: speaker-turn-grouped, ~400 tokens per chunk, 1-turn overlap
- Citations: every answer cites `episode_slug` + `timestamp_seconds`; UI links to `youtube_url&t=Ns`

## Modes

- **Ask** (`/`): freeform Q&A with inline citations
