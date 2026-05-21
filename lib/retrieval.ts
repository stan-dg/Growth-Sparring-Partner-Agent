import { sql } from "./db";
import { embedQuery, EMBED_DIMS } from "./embeddings";

export type RetrievedChunk = {
  episode_slug: string;
  guest: string;
  episode_title: string;
  youtube_url: string;
  timestamp_seconds: number;
  speaker: string;
  text: string;
  similarity: number;
};

export async function retrieve(query: string, k = 8): Promise<RetrievedChunk[]> {
  const vec = await embedQuery(query);
  if (vec.length !== EMBED_DIMS) throw new Error(`Embedding dim mismatch: ${vec.length}`);
  const vecLiteral = `[${vec.join(",")}]`;

  const rows = await sql<RetrievedChunk[]>`
    SELECT
      c.episode_slug,
      e.guest,
      e.title AS episode_title,
      e.youtube_url,
      c.timestamp_seconds,
      c.speaker,
      c.text,
      1 - (c.embedding <=> ${vecLiteral}::vector) AS similarity
    FROM chunks c
    JOIN episodes e ON e.slug = c.episode_slug
    ORDER BY c.embedding <=> ${vecLiteral}::vector
    LIMIT ${k}
  `;
  return rows;
}

export async function retrieveMulti(queries: string[], kPer = 5): Promise<RetrievedChunk[]> {
  const all = await Promise.all(queries.map(q => retrieve(q, kPer)));
  const seen = new Map<string, RetrievedChunk>();
  for (const arr of all) {
    for (const c of arr) {
      const key = `${c.episode_slug}:${c.timestamp_seconds}`;
      const prev = seen.get(key);
      if (!prev || prev.similarity < c.similarity) seen.set(key, c);
    }
  }
  return Array.from(seen.values()).sort((a, b) => b.similarity - a.similarity);
}
