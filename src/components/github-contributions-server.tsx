import { getContributions } from "@/lib/github";
import { GitHubContributions } from "@/components/github-contributions";

// Server component: fetches at build/ISR time via Vercel Data Cache (6h).
// On upstream failure pass null, not mock data: the client then shows its
// skeleton and fetches for real (proxy, then direct upstream). Substituting
// mock here made the client cache the mock as if it were fresh data.
export async function GitHubContributionsServer() {
  const data = await getContributions();
  return <GitHubContributions initialData={data} />;
}
