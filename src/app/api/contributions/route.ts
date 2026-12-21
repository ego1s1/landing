import { NextResponse } from "next/server";
import { getContributions } from "@/lib/github";
import { GH_REVALIDATE_SECONDS } from "@/lib/constants";

export const revalidate = 21600; // 6 hours ISR — Vercel Data Cache + CDN (keep in sync with GH_REVALIDATE_SECONDS)

const CACHE_CONTROL = `public, s-maxage=${GH_REVALIDATE_SECONDS}, stale-while-revalidate=3600, stale-if-error=86400`;
const CDN_CACHE_CONTROL = `public, s-maxage=${GH_REVALIDATE_SECONDS}, stale-while-revalidate=3600`;

export async function GET() {
  const data = await getContributions();
  if (!data) {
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
