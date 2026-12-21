import { z } from "zod";
import { SITE_CONFIG } from "@/lib/site";
import { GH_REVALIDATE_SECONDS } from "@/lib/constants";
import { generateMockContributionDays } from "@/lib/contributions-mock";
import { fetchJson } from "@/lib/server/http";

// Shared types + fetcher for Vercel Data Cache / ISR.
// Used by both the API route and server components so the fetch is deduplicated
// via Vercel's Data Cache (next.revalidate) and only hits the upstream
// https://github-contributions-api.jogruber.de every 6 hours globally.

const ContributionDaySchema = z.object({
  date: z.string(),
  count: z.number().int().min(0).max(100),
  level: z.number().int().min(0).max(4),
});

export type ContributionDay = z.infer<typeof ContributionDaySchema>;

// Upstream `total` may be a record; our server always derives a number.
const ContributionsResponseSchema = z.object({
  total: z.union([z.number(), z.record(z.string(), z.number())]),
  contributions: z.array(ContributionDaySchema).max(500),
});

export type ContributionsData = {
  total: number;
  contributions: ContributionDay[];
};

export function generateMockContributions(): ContributionsData {
  const contributions = generateMockContributionDays();
  return { total: contributions.reduce((a, d) => a + d.count, 0), contributions };
}

/**
 * Server-only fetch with Vercel Data Cache. Returns validated + capped data
 * or null on failure (caller should fallback to mock/placeholder).
 * Must be called from server components / route handlers.
 */
export async function getContributions(): Promise<ContributionsData | null> {
  const username = SITE_CONFIG.githubUsername;
  const json = await fetchJson(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`, {
    timeoutMs: 5000,
    // Vercel Data Cache — globally cached 6h, no per-request upstream hit
    revalidateSeconds: GH_REVALIDATE_SECONDS,
  });
  const parsed = ContributionsResponseSchema.safeParse(json);
  if (!parsed.success) return null;

  // Derive total from the returned days — upstream `total` (e.g. {lastYear})
  // covers a different window than the capped/sliced contributions, so
  // passing it through makes the displayed count disagree with the grid.
  const contributions = parsed.data.contributions.slice(-400);
  return {
    total: contributions.reduce((acc, d) => acc + d.count, 0),
    contributions,
  };
}
