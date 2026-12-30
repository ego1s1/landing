// Shared server-side HTTP helpers: timeout-bounded fetch with Next.js
// Data Cache revalidation. Returns null on any failure (network, timeout,
// non-2xx, invalid JSON) so callers branch on values, not exceptions.
// Server-only: importing this from client code would bundle nothing useful
// and fail at runtime on the fetch cache options.

// Static-export builds (GitHub Pages) have no Data Cache: `next: { revalidate }`
// is unsupported there, so fetch plainly and bake the response at build time.
// The env flag is unset on Vercel, keeping Data Cache / ISR behaviour intact.
export const isStaticExport =
  process.env.PAGES_STATIC === "1" || process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

interface FetchOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  revalidateSeconds: number;
}

export async function fetchText(url: string, { headers, timeoutMs = 8000, revalidateSeconds }: FetchOptions): Promise<string | null> {
  // Steam rate-limits intermittently (429/503); one short-backoff retry
  // absorbs most transients instead of surfacing an error state.
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers,
        signal: controller.signal,
        // Static export: plain fetch, no Data Cache options. Vercel: ISR cache.
        ...(isStaticExport ? {} : { next: { revalidate: revalidateSeconds } }),
      });
      if (res.ok) return await res.text();
      if (res.status !== 429 && res.status < 500) return null;
    } catch {
      // fall through to retry
    } finally {
      clearTimeout(timeout);
    }
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return null;
}

export async function fetchJson(url: string, options: FetchOptions): Promise<unknown> {
  const text = await fetchText(url, { ...options, headers: { Accept: "application/json", ...options.headers } });
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
