import { GH_CONTRIB_DAYS } from "@/lib/constants";
import type { ContributionDay } from "@/lib/github";

// Deterministic offline fallback, shared by the server fetcher and the
// client component. Pure data with no server imports, so it is safe to
// bundle on the client.
export function generateMockContributionDays(): ContributionDay[] {
  const days: ContributionDay[] = [];
  const today = new Date();
  for (let i = GH_CONTRIB_DAYS - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const seed = d.getDate() + d.getMonth() * 3;
    const count = seed % 7 === 0 ? 5 : seed % 5 === 0 ? 3 : seed % 3 === 0 ? 1 : 0;
    const level = count === 0 ? 0 : count >= 5 ? 4 : count >= 3 ? 3 : 2;
    days.push({ date: d.toISOString().slice(0, 10), count, level });
  }
  return days;
}
