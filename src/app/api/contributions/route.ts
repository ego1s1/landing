import { NextResponse } from "next/server";
import { getContributions } from "@/lib/github";
import { GH_REVALIDATE_SECONDS } from "@/lib/constants";

// Static export (GitHub Pages, PAGES_STATIC=1): route handlers only export
// when statically prerenderable — no request input is read here, so force
// static and the handler runs once at build time, emitting
// /api/contributions/index.json under out/. The `revalidate` export below
// stays a plain literal (Next rejects conditional config exports); it is a
// no-op in export builds, and the http helper skips Data Cache options
// there. The flag is compile-time constant per build (next.config `env`),
// so tree-shaking keeps exactly one shape in each bundle.
const isStaticExport =
  process.env.PAGES_STATIC === "1" || process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

export const dynamic = "force-static";
// NOTE: `revalidate` must be a literal — Next rejects conditional exports
// ("Unsupported node type ConditionalExpression"). 21600 is harmless in
// static-export builds (no Data Cache there); the http helper already
// skips `next: { revalidate }` when PAGES_STATIC=1.
export const revalidate = 21600; // 6 hours ISR — Vercel Data Cache + CDN (keep in sync with GH_REVALIDATE_SECONDS)

const CACHE_CONTROL = `public, s-maxage=${GH_REVALIDATE_SECONDS}, stale-while-revalidate=3600, stale-if-error=86400`;
const CDN_CACHE_CONTROL = `public, s-maxage=${GH_REVALIDATE_SECONDS}, stale-while-revalidate=3600`;

export async function GET() {
  const data = await getContributions();
  if (!data) {
    // Static export cannot serve a 502 at request time (no server on Pages):
    // emit an empty, valid-shaped payload so the client cache/mock fallback
    // engages instead of caching an error. Vercel keeps the real 502.
    if (isStaticExport) {
      return NextResponse.json({ total: 0, contributions: [] });
    }
    return NextResponse.json({ error: "Upstream failed" }, { status: 502 });
  }
  return NextResponse.json(data, {
    headers: {
      // Vercel CDN: serve stale for 1h while revalidating, allow stale-if-error for 24h
      "Cache-Control": CACHE_CONTROL,
      "CDN-Cache-Control": CDN_CACHE_CONTROL,
      "Vercel-CDN-Cache-Control": CDN_CACHE_CONTROL,
    },
  });
}
