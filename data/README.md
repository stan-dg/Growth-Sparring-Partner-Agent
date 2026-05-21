# Transcripts source

The ingest script (`scripts/ingest.ts`) reads transcripts from `data/transcripts/`. That directory is intentionally empty in this repo — it's populated from the public source:

```bash
git clone https://github.com/ChatPRD/lennys-podcast-transcripts.git data/transcripts
```

Then run `npm run db:init && npm run ingest` from the project root.
