import matter from "gray-matter";
import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

export type EpisodeMeta = {
  slug: string;
  guest: string;
  title: string;
  youtube_url: string;
  published_date: string | null;
  duration_seconds: number | null;
  description: string;
};

export type Turn = {
  speaker: string;
  timestamp_seconds: number;
  text: string;
};

export type Chunk = {
  chunk_index: number;
  timestamp_seconds: number;
  speaker: string;
  text: string;
};

// Matches "Speaker (HH:MM:SS):", "Speaker (MM:SS):", or just "Speaker:" on its own line.
const TURN_RE = /^([A-Za-z][^\(\):\n]{0,79})\s*(?:\(((?:\d{1,2}:){1,2}\d{2})\))?:\s*$/;
// Matches inline format: "[HH:MM:SS] Speaker: text..." (timestamp prefix, text on same line)
const INLINE_RE = /^\[((?:\d{1,2}:){1,2}\d{2})\]\s*([A-Za-z][^\(\):\n]{0,79}):\s*(.+)$/;

function parseTimestamp(ts: string): number {
  const parts = ts.split(":").map(p => parseInt(p, 10));
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

export function parseTurns(body: string): Turn[] {
  const lines = body.split(/\r?\n/);
  const turns: Turn[] = [];
  let current: Turn | null = null;
  let runningTs = 0;

  for (const line of lines) {
    const inline = line.match(INLINE_RE);
    if (inline) {
      if (current) turns.push(current);
      const [, ts, speaker, body] = inline;
      const seconds = parseTimestamp(ts);
      runningTs = seconds;
      current = { speaker: speaker.trim(), timestamp_seconds: seconds, text: body.trim() };
      continue;
    }
    const m = line.match(TURN_RE);
    if (m) {
      if (current) turns.push(current);
      const [, speaker, ts] = m;
      const seconds = ts ? parseTimestamp(ts) : runningTs;
      runningTs = seconds;
      current = { speaker: speaker.trim(), timestamp_seconds: seconds, text: "" };
    } else if (current) {
      const t = line.trim();
      if (t.length === 0) {
        if (current.text.length > 0) current.text += "\n";
      } else {
        current.text += (current.text.length > 0 ? " " : "") + t;
      }
    }
  }
  if (current) turns.push(current);
  return turns;
}

// Rough token estimate: ~4 chars per token for English transcripts.
const approxTokens = (s: string) => Math.ceil(s.length / 4);

export function chunkTurns(turns: Turn[], targetTokens = 400, overlap = 1): Chunk[] {
  if (turns.length === 0) return [];

  const chunks: Chunk[] = [];
  let i = 0;
  let chunkIndex = 0;

  while (i < turns.length) {
    let j = i;
    let tokens = 0;
    const buf: Turn[] = [];

    while (j < turns.length && tokens < targetTokens) {
      buf.push(turns[j]);
      tokens += approxTokens(turns[j].text);
      j++;
    }

    const first = buf[0];
    const text = buf
      .map(t => `${t.speaker}: ${t.text}`)
      .join("\n");

    chunks.push({
      chunk_index: chunkIndex++,
      timestamp_seconds: first.timestamp_seconds,
      speaker: buf.map(t => t.speaker).filter((v, k, a) => a.indexOf(v) === k).join(" / "),
      text,
    });

    if (j >= turns.length) break;
    i = Math.max(j - overlap, i + 1);
  }

  return chunks;
}

export function parseEpisodeMeta(slug: string, frontmatter: Record<string, unknown>): EpisodeMeta {
  const get = (k: string) => {
    const v = frontmatter[k];
    return typeof v === "string" ? v : "";
  };
  const getNum = (k: string) => {
    const v = frontmatter[k];
    return typeof v === "number" ? v : null;
  };

  return {
    slug,
    guest: get("guest") || get("guests") || slug,
    title: get("title") || get("episode_title") || slug,
    youtube_url: get("youtube_url") || get("url") || "",
    published_date: get("publish_date") || get("published_date") || get("date") || null,
    duration_seconds: getNum("duration") || getNum("duration_seconds"),
    description: get("description") || get("summary") || "",
  };
}

export async function listEpisodeDirs(transcriptsRoot: string): Promise<string[]> {
  const episodesDir = join(transcriptsRoot, "episodes");
  const entries = await readdir(episodesDir);
  const out: string[] = [];
  for (const e of entries) {
    const full = join(episodesDir, e);
    const s = await stat(full);
    if (s.isDirectory()) out.push(e);
  }
  return out.sort();
}

export async function loadEpisode(transcriptsRoot: string, slug: string): Promise<{ meta: EpisodeMeta; body: string } | null> {
  const path = join(transcriptsRoot, "episodes", slug, "transcript.md");
  let raw: string;
  try { raw = await readFile(path, "utf8"); } catch { return null; }
  const parsed = matter(raw);
  return {
    meta: parseEpisodeMeta(slug, parsed.data as Record<string, unknown>),
    body: parsed.content,
  };
}

export function youtubeLinkAt(youtubeUrl: string, seconds: number): string {
  if (!youtubeUrl) return "";
  const sep = youtubeUrl.includes("?") ? "&" : "?";
  return `${youtubeUrl}${sep}t=${seconds}s`;
}

export function formatTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}
