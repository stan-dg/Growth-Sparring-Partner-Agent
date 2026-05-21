import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __sql: ReturnType<typeof postgres> | undefined;
}

function getClient() {
  if (global.__sql) return global.__sql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  global.__sql = postgres(url, {
    ssl: url.includes("sslmode=require") ? "require" : undefined,
    max: 10,
    idle_timeout: 20,
    prepare: false,
  });
  return global.__sql;
}

// Lazy proxy: defers DB client construction until first use, so `next build` works without DATABASE_URL.
const handler: ProxyHandler<() => unknown> = {
  apply(_target, _thisArg, args) {
    return (getClient() as unknown as (...a: unknown[]) => unknown).apply(undefined, args);
  },
  get(_target, prop) {
    const client = getClient() as unknown as Record<string | symbol, unknown>;
    const value = client[prop];
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(client) : value;
  },
};

export const sql = new Proxy(function () {}, handler) as unknown as ReturnType<typeof postgres>;
