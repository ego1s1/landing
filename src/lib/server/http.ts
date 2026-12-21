// Shared server-side HTTP helpers: timeout-bounded fetch with Next.js
// Data Cache revalidation. Returns null on any failure (network, timeout,
// non-2xx, invalid JSON) so callers branch on values, not exceptions.
// Server-only: importing this from client code would bundle nothing useful
// and fail at runtime on the fetch cache options.

interface FetchOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  revalidateSeconds: number;
}

export async function fetchText(url: string, { headers, timeoutMs = 8000, revalidateSeconds }: FetchOptions): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
      next: { revalidate: revalidateSeconds },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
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
