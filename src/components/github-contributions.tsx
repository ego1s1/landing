"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { SITE_CONFIG } from "@/lib/site";
import { GH_CACHE_TTL_MS, GH_CACHE_STALE_MS, GH_CONTRIB_WEEKS, GH_CONTRIB_DAYS } from "@/lib/constants";
import type { ContributionsData, ContributionDay } from "@/lib/github";
import { generateMockContributionDays } from "@/lib/contributions-mock";

const CACHE_KEY = `gh-contribs-${SITE_CONFIG.githubUsername}`;

// Theme-aware level colors — uses --th-green with opacity steps
function levelClass(level: number): string {
  switch (level) {
    case 0:
      return "bg-[var(--th-surface-alt)] border border-[var(--th-border-subtle)]/30";
    case 1:
      return "bg-[var(--th-green)]/30 border border-[var(--th-green)]/20";
    case 2:
      return "bg-[var(--th-green)]/55 border border-[var(--th-green)]/30";
    case 3:
      return "bg-[var(--th-green)]/85 border border-[var(--th-green)]/40";
    case 4:
      return "bg-[var(--th-green)] border border-[var(--th-green)]";
    default:
      return "bg-[var(--th-surface-alt)] border border-[var(--th-border-subtle)]/30";
  }
}

// Fallback mock lives in lib/contributions-mock, shared with the server.

// The client only reads `contributions` and derives the label from the
// displayed days, so the payload guard checks nothing else. That keeps
// pre-fix localStorage entries (record-shaped `total`) usable as cache.
type ContributionsPayload = Pick<ContributionsData, "contributions">;

function isContributionDay(value: unknown): value is ContributionDay {
  return (
    typeof value === "object" &&
    value !== null &&
    "date" in value &&
    typeof value.date === "string" &&
    "count" in value &&
    typeof value.count === "number" &&
    "level" in value &&
    typeof value.level === "number"
  );
}

function hasContributions(value: unknown): value is ContributionsPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    "contributions" in value &&
    Array.isArray(value.contributions) &&
    value.contributions.every(isContributionDay)
  );
}

type GhCacheEntry = { data: ContributionsPayload; ts: number };

function isGhCacheEntry(value: unknown): value is GhCacheEntry {
  return (
    typeof value === "object" &&
    value !== null &&
    "ts" in value &&
    typeof value.ts === "number" &&
    "data" in value &&
    hasContributions(value.data)
  );
}

// Server-renderable skeleton — used as Suspense fallback on first visit before JS/hydration
export function GitHubContributionsSkeleton() {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-end justify-between px-1.5 py-1.5 font-mono shrink-0">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[var(--th-green)] text-[0.6875rem]">▣</span>
          <span className="h-[19px] w-14 rounded bg-[var(--th-surface-alt)] animate-pulse" aria-hidden />
          <span className="h-3 w-24 rounded bg-[var(--th-surface-alt)] animate-pulse" aria-hidden />
        </span>
        <span className="text-[0.6875rem] text-[var(--th-text-muted)] shrink-0 ml-2">@{SITE_CONFIG.githubUsername} ↗</span>
      </div>
      <div className="flex-1 flex items-center px-1 py-1 overflow-hidden">
        <div className="flex gap-1 w-full opacity-60 animate-pulse" aria-hidden style={{ minWidth: GH_CONTRIB_WEEKS * 12 }}>
          {Array.from({ length: GH_CONTRIB_WEEKS }).map((_, wi) => (
            <div key={wi} className="flex flex-col gap-1 flex-1 min-w-0">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="w-full aspect-square rounded-[1px] bg-[var(--th-surface-alt)] border border-[var(--th-border-subtle)]/20" />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between px-1.5 py-1 text-[0.6875rem] font-mono text-[var(--th-text-muted)] border-t border-[var(--th-border-subtle)]/15 shrink-0">
        <span className="flex items-center gap-1 text-[0.6875rem]">
          Less
          <span className="flex items-center gap-0.5 ml-1">
            <span className={`size-2 rounded-[1px] ${levelClass(0)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(1)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(2)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(3)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(4)}`} />
          </span>
          <span className="ml-0.5">More</span>
        </span>
        <span className="text-[0.6875rem]">swipe / scroll →</span>
      </div>
    </div>
  );
}

export function GitHubContributions({ initialData }: { initialData?: ContributionsData | null }) {
  const initialDays = initialData?.contributions ? initialData.contributions.slice(-GH_CONTRIB_DAYS) : null;

  const [days, setDays] = useState<ContributionDay[] | null>(initialDays);
  const [loading, setLoading] = useState(!initialDays);

  const load = useCallback(async () => {
    // 1. Try cache first for instant paint
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed: unknown = JSON.parse(cached);
        if (isGhCacheEntry(parsed) && Date.now() - parsed.ts < GH_CACHE_TTL_MS && parsed.data.contributions.length) {
          setDays(parsed.data.contributions.slice(-GH_CONTRIB_DAYS));
          setLoading(false);
          if (Date.now() - parsed.ts < GH_CACHE_STALE_MS) return;
        }
      } else if (initialData) {
        // Seed cache from SSR initialData so next visits don't need a fetch
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ data: initialData, ts: Date.now() }));
        } catch {}
        // If we have fresh SSR data, skip immediate re-fetch for 1h (client-side stale-while-revalidate)
        // CDN still shields upstream, but this saves even the CDN hit on repeated navigations
        return;
      }
    } catch {
      // ignore cache parse errors
    }

    // 2. Fetch fresh. Order depends on the build: on Vercel the same-origin
    //    proxy is CDN-cached (6h) and shields the upstream, so it goes first
    //    with the direct upstream as fallback (its origin is CSP-allowed).
    //    On the GitHub Pages static export there is no proxy server: the
    //    build-time /api/contributions/index.json is a frozen snapshot, so
    //    the direct upstream goes first and the snapshot is only a fallback.
    //    Both paths are try/catch-guarded and end at the mock.
    const applyData = (data: unknown): boolean => {
      if (!hasContributions(data) || !data.contributions.length) return false;
      setDays(data.contributions.slice(-GH_CONTRIB_DAYS));
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
      } catch {
        // QuotaExceededError — ignore, cache is best-effort
      }
      return true;
    };
    const fetchUpstreamDirect = async (): Promise<boolean> => {
      const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${SITE_CONFIG.githubUsername}?y=last`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return false;
      return applyData(await res.json());
    };
    const fetchProxy = async (): Promise<boolean> => {
      const res = await fetch(`/api/contributions`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return false;
      return applyData(await res.json());
    };
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
    try {
      const applied = isStaticExport
        ? (await fetchUpstreamDirect().catch(() => false)) || (await fetchProxy().catch(() => false))
        : (await fetchProxy().catch(() => false)) || (await fetchUpstreamDirect().catch(() => false));
      if (!applied) throw new Error("all sources failed");
    } catch {
      // Fallback: keep SSR data if we have it, else mock for offline / API down
      setDays((prev) => (prev?.length ? prev : generateMockContributionDays()));
    } finally {
      setLoading(false);
    }
  }, [initialData]);

  useEffect(() => {
    load();
  }, [load]);

  // Keep the newest end (right) in view by default. Once the user scrolls
  // away from the end, stop re-pinning so we never fight their position.
  const gridRef = useRef<HTMLDivElement>(null);
  const pinnedToEnd = useRef(true);

  useEffect(() => {
    const el = gridRef.current;
    if (el && pinnedToEnd.current) el.scrollLeft = el.scrollWidth;
  }, [days]);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const handleGridScroll = () => {
    const el = gridRef.current;
    if (!el) return;
    pinnedToEnd.current = el.scrollWidth - el.scrollLeft - el.clientWidth < 8;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  useEffect(() => {
    handleGridScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  // Every path that sets `days` already slices to the last GH_CONTRIB_DAYS,
  // so no second cap against a poisoned cache is needed here.
  const weeks: ContributionDay[][] = [];
  if (days) {
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }
  }

  // Label must match the grid actually shown: upstream/cached `total` covers
  // the full payload (365/366 days), while the grid only renders the last
  // GH_CONTRIB_WEEKS weeks — derive the count from the displayed days.
  const displayedTotal = days ? days.reduce((acc, d) => acc + d.count, 0) : null;
  const totalValue = displayedTotal !== null ? Math.min(displayedTotal, 99999).toLocaleString() : "—";

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header — compact */}
      <div className="flex items-end justify-between px-1.5 py-1.5 font-mono shrink-0">
        <span className="flex items-baseline gap-1.5 min-w-0">
          <span className="shrink-0 text-[var(--th-green)] text-[0.6875rem]">▣</span>
          <span className="shrink-0 text-[1.1875rem] leading-none font-bold tabular-nums text-[var(--th-green)]">{totalValue}</span>
          <span className="shrink-0 text-[0.6875rem] font-semibold text-[var(--th-text)]">contributions</span>
          <span className="hidden text-[0.6875rem] text-[var(--th-text-muted)] sm:inline">· 1y</span>
        </span>
        <a
          href={SITE_CONFIG.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[0.6875rem] text-[var(--th-text-muted)] hover:text-[var(--th-cyan)] underline decoration-dotted underline-offset-2 shrink-0 ml-2"
        >
          @{SITE_CONFIG.githubUsername} ↗
        </a>
      </div>

      {/* Grid — horizontally scrollable, 52w, starts at 1y ago — scrollbar hidden by default */}
      <div
        ref={gridRef}
        onScroll={handleGridScroll}
        className="flex-1 flex items-center px-1 py-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        style={{
          WebkitMaskImage: `linear-gradient(to right, ${canScrollLeft ? "transparent" : "black"} 0, black ${canScrollLeft ? 28 : 0}px, black calc(100% - ${canScrollRight ? 28 : 0}px), ${canScrollRight ? "transparent" : "black"} 100%)`,
          maskImage: `linear-gradient(to right, ${canScrollLeft ? "transparent" : "black"} 0, black ${canScrollLeft ? 28 : 0}px, black calc(100% - ${canScrollRight ? 28 : 0}px), ${canScrollRight ? "transparent" : "black"} 100%)`,
        }}
      >
        {loading && !days ? (
          <div className="flex gap-1 w-full opacity-60 animate-pulse" style={{ minWidth: GH_CONTRIB_WEEKS * 12 }}>
            {Array.from({ length: GH_CONTRIB_WEEKS }).map((_, wi) => (
              <div key={wi} className="flex flex-col gap-1 flex-1 min-w-0">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="w-full aspect-square rounded-[1px] bg-[var(--th-surface-alt)] border border-[var(--th-border-subtle)]/20" />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex gap-1 w-full" style={{ minWidth: GH_CONTRIB_WEEKS * 12 }}>
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-1 flex-1 min-w-0">
                {week.map((day, di) => (
                  <div
                    key={day.date}
                    title={`${day.count} on ${day.date}`}
                    style={{ animationDelay: `${wi * 18 + di * 6}ms` }}
                    className={`contrib-cell w-full aspect-square rounded-[1px] ${levelClass(day.level)} transition-colors`}
                  />
                ))}
                {week.length < 7 &&
                  Array.from({ length: 7 - week.length }).map((_, i) => (
                    <div key={`pad-${wi}-${i}`} className="w-full aspect-square bg-transparent" />
                  ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer — legend, no cached text */}
      <div className="flex items-center justify-between px-1.5 py-1 text-[0.6875rem] font-mono text-[var(--th-text-muted)] border-t border-[var(--th-border-subtle)]/15 shrink-0">
        <span className="flex items-center gap-1 text-[0.6875rem]">
          Less
          <span className="flex items-center gap-0.5 ml-1">
            <span className={`size-2 rounded-[1px] ${levelClass(0)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(1)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(2)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(3)}`} />
            <span className={`size-2 rounded-[1px] ${levelClass(4)}`} />
          </span>
          <span className="ml-0.5">More</span>
        </span>
        <span className="text-[0.6875rem]">swipe / scroll →</span>
      </div>
    </div>
  );
}
