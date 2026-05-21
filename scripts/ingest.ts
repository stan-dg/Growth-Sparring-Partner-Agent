import postgres from "postgres";
import { join } from "node:path";
import {
  listEpisodeDirs,
  loadEpisode,
  parseTurns,
  chunkTurns,
  type EpisodeMeta,
  type Chunk,
} from "../lib/transcripts";
import { embedDocuments, EMBED_DIMS } from "../lib/embeddings";

const TRANSCRIPTS_ROOT = join(process.cwd(), "data", "transcripts");
const DRY_RUN = process.argv.includes("--dry-run");
const LIMIT_ARG = process.argv.find(a => a.startsWith("--limit="));
const LIMIT = LIMIT_ARG ? parseInt(LIMIT_ARG.split("=")[1]) : Infinity;
const ONLY = process.argv.find(a => a.startsWith("--only="))?.split("=")[1];

const url = process.env.DATABASE_URL;
if (!DRY_RUN && !url) {
  console.error("DATABASE_URL is not set. Add it to .env.local");
  process.exit(1);
}

const sql = DRY_RUN
  ? null
  : postgres(url!, {
      ssl: url!.includes("sslmode=require") ? "require" : undefined,
      prepare: false,
    });

async function upsertEpisode(meta: EpisodeMeta) {
  if (!sql) return;
  await sql`
    INSERT INTO episodes (slug, guest, title, youtube_url, published_date, duration_seconds, description)
    VALUES (${meta.slug}, ${meta.guest}, ${meta.title}, ${meta.youtube_url}, ${meta.published_date}, ${meta.duration_seconds}, ${meta.description})
    ON CONFLICT (slug) DO UPDATE SET
      guest = EXCLUDED.guest,
      title = EXCLUDED.title,
      youtube_url = EXCLUDED.youtube_url,
      published_date = EXCLUDED.published_date,
      duration_seconds = EXCLUDED.duration_seconds,
      description = EXCLUDED.description
  `;
}

async function alreadyIngested(slug: string): Promise<boolean> {
  if (!sql) return false;
  const rows = await sql<{ count: number }[]>`
    SELECT count(*)::int AS count FROM chunks WHERE episode_slug = ${slug}
  `;
  return rows[0].count > 0;
}

async function insertChunks(slug: string, chunks: Chunk[], embeddings: number[][]) {
  if (!sql) return;
  await sql`DELETE FROM chunks WHERE episode_slug = ${slug}`;
  const rows = chunks.map((c, i) => ({
    episode_slug: slug,
    chunk_index: c.chunk_index,
    timestamp_seconds: c.timestamp_seconds,
    speaker: c.speaker,
    text: c.text,
    embedding: `[${embeddings[i].join(",")}]`,
  }));
  // Insert in batches to keep query size sane.
  const batchSize = 100;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    await sql`
      INSERT INTO chunks ${sql(batch, "episode_slug", "chunk_index", "timestamp_seconds", "speaker", "text", "embedding")}
    `;
  }
}

async function main() {
  console.log(`→ scanning ${TRANSCRIPTS_ROOT}`);
  const slugs = (await listEpisodeDirs(TRANSCRIPTS_ROOT))
    .filter(s => !ONLY || s === ONLY)
    .slice(0, LIMIT);
  console.log(`→ found ${slugs.length} episodes${DRY_RUN ? " (dry run)" : ""}`);

  let totalChunks = 0;
  let skipped = 0;
  let processed = 0;
  const t0 = Date.now();

  for (const slug of slugs) {
    const ep = await loadEpisode(TRANSCRIPTS_ROOT, slug);
    if (!ep) { console.warn(`  ! ${slug}: no transcript.md`); continue; }

    const turns = parseTurns(ep.body);
    const chunks = chunkTurns(turns);

    if (chunks.length === 0) {
      console.warn(`  ! ${slug}: 0 chunks (parsed ${turns.length} turns)`);
      continue;
    }

    if (DRY_RUN) {
      console.log(`  · ${slug}: ${turns.length} turns → ${chunks.length} chunks`);
      totalChunks += chunks.length;
      processed++;
      continue;
    }

    if (await alreadyIngested(slug)) {
      console.log(`  · ${slug}: already ingested, skipping`);
      skipped++;
      continue;
    }

    await upsertEpisode(ep.meta);
    const embeddings = await embedDocuments(chunks.map(c => c.text));
    if (embeddings.some(e => e.length !== EMBED_DIMS)) {
      throw new Error(`Embedding dim mismatch for ${slug}`);
    }
    await insertChunks(slug, chunks, embeddings);

    totalChunks += chunks.length;
    processed++;
    const rate = processed / ((Date.now() - t0) / 1000);
    console.log(`  ✓ ${slug}: ${chunks.length} chunks (${processed}/${slugs.length} @ ${rate.toFixed(2)}/s)`);
  }

  console.log(`\n✓ done. processed=${processed} skipped=${skipped} chunks=${totalChunks} in ${(Date.now()-t0)/1000}s`);
  if (sql) await sql.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
