import Link from 'next/link';

export const metadata = {
  title: 'How it was built — Your Growth Sparring Partner',
};

const STACK = [
  { label: 'Next.js 16', what: 'App framework (RSC + streaming)' },
  { label: 'TypeScript', what: 'End-to-end typing' },
  { label: 'Tailwind v4', what: 'Styling (neobrutalist + DeepL palette)' },
  { label: 'AI SDK v6', what: 'Streaming LLM responses' },
  { label: 'Claude Sonnet 4.6', what: 'Answer synthesis' },
  { label: 'Voyage voyage-3-large', what: 'Embeddings (1024 dims)' },
  { label: 'Neon Postgres', what: 'Serverless DB host' },
  { label: 'pgvector', what: 'Cosine vector search' },
];

const PIPELINE = [
  {
    n: 1,
    title: 'Source',
    body: 'Every public Lenny\'s Podcast transcript, pulled from the open ChatPRD/lennys-podcast-transcripts GitHub repo as a git submodule. Three text formats coexist; a parser normalizes all of them into speaker + timestamp + text.',
    color: 'bg-sb-200',
  },
  {
    n: 2,
    title: 'Chunk',
    body: 'Each episode is split by speaker turn, then grouped into ~400-token chunks with 1-turn overlap. This keeps semantic units intact and gives us a precise timestamp to cite back to.',
    color: 'bg-ap-200',
  },
  {
    n: 3,
    title: 'Embed',
    body: 'Every chunk is embedded with Voyage AI\'s voyage-3-large (1024 dims). Free tier of 200M tokens/month easily covers the full corpus and any future re-ingestion.',
    color: 'bg-jg-200',
  },
  {
    n: 4,
    title: 'Store',
    body: 'Embeddings + metadata live in Neon (serverless Postgres) with the pgvector extension. An HNSW index makes cosine-similarity search snappy across thousands of moments.',
    color: 'bg-or-200',
  },
  {
    n: 5,
    title: 'Retrieve',
    body: 'On each question, we embed the query and pull the top-K most semantically similar chunks. No keyword matching — it finds the right transcript moment even when the wording differs.',
    color: 'bg-ay-200',
  },
  {
    n: 6,
    title: 'Synthesize',
    body: 'Claude Sonnet 4.6 reads the retrieved chunks and writes a grounded answer with inline [N] citations. Every citation links to a clickable YouTube timestamp.',
    color: 'bg-sb-300',
  },
];

export default function HowItWasBuilt() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b-[3px] border-black sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-sb-600 nb-border-2 rounded-md flex items-center justify-center shrink-0">
              <svg viewBox="0 0 16 16" className="w-5 h-5 fill-jg-300">
                <path d="M8 1.5L1.5 5v6L8 14.5 14.5 11V5L8 1.5z"/>
              </svg>
            </div>
            <div className="leading-tight">
              <div className="font-black text-base tracking-tight text-sb-600">Your Growth Sparring Partner</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sb-600/55">made with ♥ by Stan</div>
            </div>
          </div>
          <nav className="flex items-center gap-2 text-sm font-bold">
            <Link href="/" className="px-3 py-1.5 rounded-md nb-border-2 bg-white hover:bg-ay-100">Ask</Link>
            <Link href="/how-it-was-built" className="px-3 py-1.5 rounded-md nb-border-2 bg-jg-300">How it was built</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full">
        <section className="bg-sb-200 border-b-[3px] border-black">
          <div className="max-w-5xl mx-auto px-6 py-10 md:py-12">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="nb-tag bg-white">Weekend project</span>
              <span className="nb-tag bg-jg-300">RAG · pgvector · Claude</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black heading-tighter text-sb-600 leading-[0.95] mb-4">
              How it was built.
            </h1>
            <p className="text-base md:text-lg text-sb-600/85 font-medium max-w-3xl leading-relaxed">
              A retrieval-augmented chat over Lenny&apos;s Podcast transcripts. Plain RAG pipeline — embed, store, retrieve, synthesize — wired up as a Next.js app and pointed at B2B marketing&apos;s most common GTM questions.
            </p>
          </div>
        </section>

        {/* PIPELINE */}
        <section className="border-b-[3px] border-black">
          <div className="max-w-5xl mx-auto px-6 py-12">
            <h2 className="text-2xl md:text-3xl font-black heading-tighter text-sb-600 mb-2">The pipeline</h2>
            <p className="text-sb-600/70 mb-8 font-medium">Six steps, all running on free or generous-tier services.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {PIPELINE.map(step => (
                <div key={step.n} className={`${step.color} nb-card p-6`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 bg-black text-white font-black text-base flex items-center justify-center rounded-md">{step.n}</div>
                    <h3 className="text-lg font-black heading-tight text-black">{step.title}</h3>
                  </div>
                  <p className="text-sm font-medium text-black/85 leading-relaxed">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* STACK */}
        <section className="border-b-[3px] border-black bg-qg-100">
          <div className="max-w-5xl mx-auto px-6 py-12">
            <h2 className="text-2xl md:text-3xl font-black heading-tighter text-sb-600 mb-2">Stack at a glance</h2>
            <p className="text-sb-600/70 mb-8 font-medium">No exotic infra. Everything could be swapped without rewriting the UI.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STACK.map(s => (
                <div key={s.label} className="bg-white nb-border-2 rounded-md px-4 py-3 flex items-center gap-3">
                  <span className="nb-tag bg-jg-300">{s.label}</span>
                  <span className="text-sm font-medium text-sb-600/85">{s.what}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CREDITS */}
        <section>
          <div className="max-w-5xl mx-auto px-6 py-12">
            <h2 className="text-2xl md:text-3xl font-black heading-tighter text-sb-600 mb-2">Credits & links</h2>
            <p className="text-sb-600/70 mb-6 font-medium">Standing on the shoulders of giants.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CreditCard
                title="Lenny's Podcast"
                body="The actual source material — interviews with operators across product, growth, and GTM."
                href="https://www.youtube.com/@LennysPodcast"
                cta="Watch on YouTube →"
                color="bg-or-300"
              />
              <CreditCard
                title="ChatPRD transcripts repo"
                body="Open transcripts of every episode, kept up to date by the ChatPRD team. We pull this as a git submodule."
                href="https://github.com/ChatPRD/lennys-podcast-transcripts"
                cta="View on GitHub →"
                color="bg-ap-200"
              />
            </div>

            <div className="mt-10 nb-card bg-ay-200 p-6">
              <div className="text-xs font-black uppercase tracking-wider text-sb-600 mb-2">Made with ♥ by Stan</div>
              <p className="text-sm font-medium text-sb-600/85 mb-3">
                Have feedback, an idea for what to add, or want to build something similar for your team? Reach out.
              </p>
              <a
                href="mailto:eustachy.bielecki@gmail.com?subject=Growth%20Sparring%20Partner"
                className="nb-btn"
              >
                eustachy.bielecki@gmail.com →
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-[3px] border-black bg-white">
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
    </div>
  );
}

function CreditCard({ title, body, href, cta, color }: { title: string; body: string; href: string; cta: string; color: string }) {
  return (
    <div className={`${color} nb-card p-5`}>
      <h3 className="text-lg font-black heading-tight text-black mb-2">{title}</h3>
      <p className="text-sm font-medium text-black/85 mb-4 leading-relaxed">{body}</p>
      <a href={href} target="_blank" rel="noreferrer" className="nb-btn nb-btn-secondary">{cta}</a>
    </div>
  );
}
