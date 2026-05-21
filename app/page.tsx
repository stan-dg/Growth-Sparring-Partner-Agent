'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';

type Source = {
  n: number;
  episode_slug: string;
  guest: string;
  episode_title: string;
  timestamp_seconds: number;
  timestamp_label: string;
  youtube_url: string;
  snippet: string;
  similarity: number;
};

type Stats = { episodes: number; chunks: number; hours: number };

const EXAMPLES = [
  "How do top B2B brands position against larger incumbents?",
  "What's the playbook for fixing a flat demand-gen funnel?",
  "How do top marketing leaders structure pricing experiments?",
  "What does great B2B content marketing actually look like?",
  "How should marketing and sales align on pipeline ownership?",
  "How do top brands launch into a new geography or segment?",
];

const TOPIC_CHIPS = [
  'Positioning & messaging',
  'Demand generation',
  'Brand & content',
  'Pricing & monetization',
  'GTM org structure',
  'Sales–marketing alignment',
  'Category creation',
  'Launches & campaigns',
];

export default function Home() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highlightedSource, setHighlightedSource] = useState<number | null>(null);
  const [stats, setStats] = useState<Stats>({ episodes: 269, chunks: 16000, hours: 350 });
  const answerEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch('/api/stats').then(r => r.json()).then((s: Stats) => {
      if (s && typeof s.episodes === 'number' && s.episodes > 0) setStats(s);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (answer) answerEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [answer]);

  async function ask(q: string) {
    setLoading(true);
    setAnswer('');
    setSources([]);
    setError(null);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line);
          if (evt.type === 'sources') setSources(evt.sources);
          else if (evt.type === 'delta') setAnswer(prev => prev + evt.text);
          else if (evt.type === 'error') setError(evt.message);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;
    ask(question);
  };

  const scrollToSource = (n: number) => {
    const el = document.getElementById(`source-${n}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedSource(n);
      setTimeout(() => setHighlightedSource(null), 1500);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header active="ask" />

      <main className="flex-1 w-full">
        {/* HERO — title + intro + input all above the fold */}
        <section className="bg-ay-200 border-b-[3px] border-black">
          <div className="max-w-5xl mx-auto px-6 py-10 md:py-12">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="nb-tag bg-white">Built for B2B marketing</span>
              <span className="nb-tag bg-jg-300">{stats.episodes}+ episodes</span>
              <span className="nb-tag bg-or-300">{stats.hours}+ hours</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-black heading-tighter text-sb-600 leading-[0.95] mb-5">
              Your Growth<br />Sparring Partner.
            </h1>

            <p className="text-base md:text-lg text-sb-600/85 leading-relaxed max-w-3xl font-medium mb-3">
              <a href="https://www.youtube.com/@LennysPodcast" target="_blank" rel="noreferrer" className="bg-white px-1.5 border-2 border-black rounded-sm hover:bg-jg-200 transition"><strong>Lenny&apos;s Podcast</strong></a> is the most-followed conversation in tech with CMOs, growth leads, demand-gen heads, and GTM operators from Stripe, Notion, Shopify, Linear, Anthropic, OpenAI, Figma and more — covering how they actually position, launch, price, and scale.
            </p>
            <p className="text-base md:text-lg text-sb-600/85 leading-relaxed max-w-3xl font-medium">
              I&apos;ve indexed every episode into a searchable knowledge base for B2B marketing teams — so you can pressure-test campaign ideas, steal proven positioning playbooks, and bring an outside-in lens into your GTM work.
            </p>

            {/* INPUT */}
            <div className="mt-7 nb-card bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="text-xs font-black uppercase tracking-wider text-sb-600">Ask anything · GTM, brand, demand, sales, pricing, positioning</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sb-600/55">⌘+Enter to send</div>
              </div>
              <form onSubmit={handleSubmit}>
                <textarea
                  ref={textareaRef}
                  value={question}
                  onChange={e => setQuestion(e.target.value)}
                  placeholder="e.g. We're entering the US enterprise market next quarter. What do top B2B marketing leaders do in the 4 weeks before a category-defining launch?"
                  rows={4}
                  disabled={loading}
                  className="w-full text-sb-600 placeholder-sb-600/35 resize-none focus:outline-none text-base leading-relaxed font-medium border-2 border-black rounded-md p-3 bg-qg-100 focus:bg-white"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit(e);
                  }}
                />
                <div className="flex items-start justify-between gap-3 mt-3">
                  <div className="text-xs text-sb-600/70 font-medium leading-snug">
                    <span className="font-black text-sb-600">How to ask:</span> Be specific. Numbers, constraints, what you&apos;ve tried — all helpful. Plain English. Every answer cites YouTube timestamps you can click.
                  </div>
                  <button type="submit" disabled={!question.trim() || loading} className="nb-btn shrink-0">
                    {loading ? 'Searching…' : 'Ask →'}
                  </button>
                </div>
              </form>

              {/* TOPIC HINTS */}
              <div className="mt-4 pt-4 border-t-2 border-black/15">
                <div className="text-[11px] font-black uppercase tracking-wider text-sb-600/65 mb-2">What you can ask about</div>
                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_CHIPS.map(c => (
                    <span key={c} className="nb-tag bg-white text-sb-600">{c}</span>
                  ))}
                </div>
              </div>

              {/* EXAMPLES — collapsible, low-key */}
              <details className="mt-4 pt-4 border-t-2 border-black/15">
                <summary className="text-[11px] font-black uppercase tracking-wider text-sb-600/65 cursor-pointer hover:text-sb-600">
                  Or pick a starter question →
                </summary>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3">
                  {EXAMPLES.map(ex => (
                    <button
                      key={ex}
                      onClick={() => { setQuestion(ex); ask(ex); }}
                      className="text-left px-3 py-2 bg-qg-100 nb-border-2 rounded-md text-xs font-semibold text-sb-600 hover:bg-ay-100 transition"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </section>

        {/* RESULTS */}
        {(error || answer || loading) && (
          <section className="max-w-5xl mx-auto w-full px-6 py-10">
            {error && (
              <div className="bg-or-200 nb-border rounded-md p-4 text-sm font-bold text-black mb-6">
                ⚠ {error}
              </div>
            )}

            {(answer || loading) && (
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
                <article className="nb-card p-6 stream-appear">
                  {loading && !answer && (
                    <div className="flex items-center gap-2 text-sb-600 text-sm font-semibold">
                      <span className="w-3 h-3 rounded-full bg-jg-400 dot-pulse" />
                      Searching {stats.chunks.toLocaleString()}+ transcript moments…
                    </div>
                  )}
                  <Markdown text={answer} onCitationClick={scrollToSource} />
                  <div ref={answerEndRef} />
                </article>

                <aside className="space-y-3">
                  <p className="text-xs font-black uppercase tracking-wider text-sb-600">
                    Sources {sources.length > 0 && `(${sources.length})`}
                  </p>
                  {sources.map(s => (
                    <SourceCard key={s.n} source={s} highlighted={highlightedSource === s.n} />
                  ))}
                </aside>
              </div>
            )}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

function Header({ active }: { active: 'ask' | 'how' }) {
  return (
    <header className="bg-white border-b-[3px] border-black sticky top-0 z-20">
      <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-sb-600 nb-border-2 rounded-md flex items-center justify-center shrink-0">
            <svg viewBox="0 0 16 16" className="w-5 h-5 fill-jg-300">
              <path d="M8 1.5L1.5 5v6L8 14.5 14.5 11V5L8 1.5zM8 3.2l5 2.7L8 8.6 3 5.9l5-2.7zM3 7.2l4.5 2.4v4.6L3 11.8V7.2zM8.5 14.2V9.6L13 7.2v4.6l-4.5 2.4z"/>
            </svg>
          </div>
          <div className="leading-tight">
            <div className="font-black text-base tracking-tight text-sb-600">Your Growth Sparring Partner</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-sb-600/55">made with ♥ by Stan</div>
          </div>
        </div>
        <nav className="flex items-center gap-2 text-sm font-bold">
          <Link href="/" className={`px-3 py-1.5 rounded-md nb-border-2 ${active==='ask' ? 'bg-jg-300' : 'bg-white hover:bg-ay-100'}`}>Ask</Link>
          <Link href="/how-it-was-built" className={`px-3 py-1.5 rounded-md nb-border-2 ${active==='how' ? 'bg-jg-300' : 'bg-white hover:bg-ay-100'}`}>How it was built</Link>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t-[3px] border-black bg-white mt-auto">
      <div className="max-w-5xl mx-auto px-6 py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-2 text-xs font-semibold text-sb-600/70">
        <span>
          Made with ♥ by Stan ·{' '}
          <a href="mailto:eustachy.bielecki@gmail.com" className="font-black text-sb-600 underline decoration-2 underline-offset-2 hover:bg-ay-200">
            eustachy.bielecki@gmail.com
          </a>
        </span>
        <span className="flex flex-wrap gap-3">
          <a href="https://www.youtube.com/@LennysPodcast" target="_blank" rel="noreferrer" className="hover:text-sb-600 underline decoration-2 underline-offset-2">Lenny&apos;s Podcast</a>
          <a href="https://github.com/ChatPRD/lennys-podcast-transcripts" target="_blank" rel="noreferrer" className="hover:text-sb-600 underline decoration-2 underline-offset-2">Transcript source</a>
        </span>
      </div>
    </footer>
  );
}

function SourceCard({ source, highlighted }: { source: Source; highlighted: boolean }) {
  return (
    <div
      id={`source-${source.n}`}
      className={`bg-white nb-border-2 rounded-md p-4 transition-all ${
        highlighted ? 'bg-ay-200 shadow-[4px_4px_0_0_#000] -translate-x-0.5 -translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start gap-2 mb-2">
        <span className="shrink-0 w-6 h-6 rounded-md bg-sb-600 text-jg-300 text-[11px] font-black flex items-center justify-center border-2 border-black">
          {source.n}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-sb-600 leading-tight">{source.guest}</p>
          <p className="text-xs font-semibold text-sb-600/65 truncate" title={source.episode_title}>{source.episode_title}</p>
        </div>
      </div>
      <p className="text-xs text-sb-600/80 leading-relaxed mb-3 line-clamp-4 font-medium">{source.snippet}</p>
      {source.youtube_url ? (
        <a
          href={source.youtube_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-black text-black bg-or-300 px-2 py-1 rounded-md nb-border-2 hover:bg-or-400 transition"
        >
          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>
          {source.timestamp_label}
        </a>
      ) : (
        <span className="text-xs font-bold text-sb-600/55">{source.timestamp_label}</span>
      )}
    </div>
  );
}

function Markdown({ text, onCitationClick }: { text: string; onCitationClick: (n: number) => void }) {
  if (!text) return null;
  const blocks = parseBlocks(text);
  return (
    <div className="prose-content text-sb-600 text-[15px] leading-relaxed space-y-3 font-medium">
      {blocks.map((b, i) => {
        if (b.kind === 'h') return <h3 key={i} className="text-base font-black heading-tight text-sb-600 mt-4 mb-1">{renderInline(b.text, onCitationClick)}</h3>;
        if (b.kind === 'ul') return (
          <ul key={i} className="list-disc pl-5 space-y-1.5">
            {b.items.map((it, j) => <li key={j}>{renderInline(it, onCitationClick)}</li>)}
          </ul>
        );
        if (b.kind === 'ol') return (
          <ol key={i} className="list-decimal pl-5 space-y-1.5">
            {b.items.map((it, j) => <li key={j}>{renderInline(it, onCitationClick)}</li>)}
          </ol>
        );
        return <p key={i}>{renderInline(b.text, onCitationClick)}</p>;
      })}
    </div>
  );
}

type Block =
  | { kind: 'p'; text: string }
  | { kind: 'h'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] };

function parseBlocks(text: string): Block[] {
  const lines = text.split('\n');
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { kind: 'ul' | 'ol'; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) {
      blocks.push({ kind: 'p', text: para.join(' ') });
      para = [];
    }
  };
  const flushList = () => {
    if (list) { blocks.push(list); list = null; }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
      flushPara(); flushList();
      blocks.push({ kind: 'h', text: line.replace(/^#+\s*/, '') });
      continue;
    }
    const ulMatch = line.match(/^[-*]\s+(.*)/);
    const olMatch = line.match(/^\d+\.\s+(.*)/);
    if (ulMatch) {
      flushPara();
      if (!list || list.kind !== 'ul') { flushList(); list = { kind: 'ul', items: [] }; }
      list.items.push(ulMatch[1]);
      continue;
    }
    if (olMatch) {
      flushPara();
      if (!list || list.kind !== 'ol') { flushList(); list = { kind: 'ol', items: [] }; }
      list.items.push(olMatch[1]);
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara(); flushList();
  return blocks;
}

function renderInline(text: string, onCitationClick: (n: number) => void): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\[\d+(?:[,\s]+\d+)*\])/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIdx) out.push(text.slice(lastIdx, match.index));
    const tok = match[0];
    if (tok.startsWith('**')) {
      out.push(<strong key={key++} className="font-black">{tok.slice(2, -2)}</strong>);
    } else {
      const nums = tok.slice(1, -1).split(/[,\s]+/).map(s => parseInt(s, 10)).filter(n => !isNaN(n));
      for (const n of nums) {
        out.push(
          <button
            key={key++}
            onClick={() => onCitationClick(n)}
            className="citation-chip"
            title={`Source ${n}`}
          >
            {n}
          </button>
        );
      }
    }
    lastIdx = match.index + tok.length;
  }
  if (lastIdx < text.length) out.push(text.slice(lastIdx));
  return out;
}
