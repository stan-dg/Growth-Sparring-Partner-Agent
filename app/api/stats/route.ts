import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const [eps] = await sql<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM episodes`;
    const [chunks] = await sql<{ n: number }[]>`SELECT COUNT(*)::int AS n FROM chunks`;
    const perEpisode = await sql<{ s: number }[]>`SELECT MAX(timestamp_seconds)::int AS s FROM chunks GROUP BY episode_slug`;
    const seconds = perEpisode.reduce((acc, row) => acc + (row.s ?? 0), 0);
    return NextResponse.json({
      episodes: eps.n,
      chunks: chunks.n,
      hours: Math.round(seconds / 3600),
    });
  } catch {
    return NextResponse.json({ episodes: 0, chunks: 0, hours: 0 }, { status: 200 });
  }
}
