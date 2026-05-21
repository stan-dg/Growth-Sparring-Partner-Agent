import Anthropic from "@anthropic-ai/sdk";
import { retrieve, type RetrievedChunk } from "@/lib/retrieval";
import { formatTimestamp, youtubeLinkAt } from "@/lib/transcripts";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM_PROMPT = `You are Your Growth Sparring Partner — an AI sparring partner for B2B marketing teams.

Your knowledge base: transcripts from Lenny Rachitsky's podcast (top product, growth, and marketing leaders from companies like Stripe, Figma, Notion, Airbnb, Linear, OpenAI).

Your job: answer the user's question using the retrieved sources below. Be specific, practical, and direct. Marketers want frameworks they can apply, not vague platitudes.

Hard rules:
- Cite EVERY substantive claim with [N] markers referring to the numbered sources below.
- If multiple sources support a point, cite all relevant ones: [1][3].
- Do NOT invent quotes or facts not in the sources.
- If the sources don't answer the question well, say so honestly — don't pad.
- Be concise. Prefer bullets and short paragraphs over walls of text.
- Voice: confident, specific, human. Not corporate. No "leverage", "seamless", "unlock potential".
- When relevant, name the guest who said it: "As Shreyas Doshi puts it [3]..." — it makes the answer more grounded.

Format your answer with markdown. Citations are inline like [1], [2].`;

type AskRequest = {
  question: string;
  history?: { role: "user" | "assistant"; content: string }[];
};

export async function POST(req: Request) {
  const { question, history = [] } = (await req.json()) as AskRequest;
  if (!question?.trim()) {
    return Response.json({ error: "question is required" }, { status: 400 });
  }

  const chunks = await retrieve(question, 8);
  const sources = chunks.map((c, i) => formatSource(c, i + 1));

  const sourcesBlock = chunks
    .map((c, i) => {
      const ts = formatTimestamp(c.timestamp_seconds);
      return `[${i + 1}] ${c.guest} — "${c.episode_title}" at ${ts}\n${c.text}`;
    })
    .join("\n\n---\n\n");

  const userPrompt = `User question: ${question}\n\nRetrieved sources:\n\n${sourcesBlock}`;

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (obj: unknown) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));

      try {
        send({ type: "sources", sources });

        const result = await anthropic.messages.stream({
          model: "claude-sonnet-4-6",
          max_tokens: 1500,
          system: [
            { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
          ],
          messages: [
            ...history.map(h => ({ role: h.role, content: h.content })),
            { role: "user" as const, content: userPrompt },
          ],
        });

        for await (const event of result) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ type: "delta", text: event.delta.text });
          }
        }
        send({ type: "done" });
      } catch (err) {
        send({ type: "error", message: err instanceof Error ? err.message : String(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache",
    },
  });
}

function formatSource(c: RetrievedChunk, n: number) {
  return {
    n,
    episode_slug: c.episode_slug,
    guest: c.guest,
    episode_title: c.episode_title,
    timestamp_seconds: c.timestamp_seconds,
    timestamp_label: formatTimestamp(c.timestamp_seconds),
    youtube_url: youtubeLinkAt(c.youtube_url, c.timestamp_seconds),
    snippet: c.text.slice(0, 400) + (c.text.length > 400 ? "…" : ""),
    similarity: c.similarity,
  };
}
