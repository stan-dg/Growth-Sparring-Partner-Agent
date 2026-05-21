import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local");
  process.exit(1);
}

const sql = postgres(url, {
  ssl: url.includes("sslmode=require") ? "require" : undefined,
  prepare: false,
});

const EMBED_DIMS = 1024;

async function main() {
  console.log("→ creating pgvector extension");
  await sql`CREATE EXTENSION IF NOT EXISTS vector`;

  console.log("→ creating episodes table");
  await sql`
    CREATE TABLE IF NOT EXISTS episodes (
      slug TEXT PRIMARY KEY,
      guest TEXT,
      title TEXT,
      youtube_url TEXT,
      published_date TEXT,
      duration_seconds INT,
      description TEXT,
      inserted_at TIMESTAMPTZ DEFAULT now()
    )
  `;

  console.log("→ creating chunks table");
  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS chunks (
      id BIGSERIAL PRIMARY KEY,
      episode_slug TEXT REFERENCES episodes(slug) ON DELETE CASCADE,
      chunk_index INT NOT NULL,
      timestamp_seconds INT NOT NULL,
      speaker TEXT,
      text TEXT NOT NULL,
      embedding vector(${EMBED_DIMS}),
      inserted_at TIMESTAMPTZ DEFAULT now(),
      UNIQUE (episode_slug, chunk_index)
    )
  `);

  console.log("→ creating indexes");
  await sql`CREATE INDEX IF NOT EXISTS chunks_episode_idx ON chunks(episode_slug)`;
  await sql`CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops)`;

  console.log("✓ schema ready");
  await sql.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
