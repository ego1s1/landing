import Image from "next/image";
import { Gamepad2 } from "lucide-react";
import { WindowShell } from "@/components/ui/window-shell";
import { getSteamData, type SteamGame, type SteamProfile, type SteamTopGame } from "@/lib/steam";
import { SITE_CONFIG } from "@/lib/site";

function formatHours(minutes: number): string {
  return minutes < 60 ? `${minutes}m` : `${(minutes / 60).toFixed(1)}h`;
}

function formatLastOnline(unixSeconds: number): string {
  const diffMs = Date.now() - unixSeconds * 1000;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(unixSeconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function regionName(code: string | undefined): string | undefined {
  if (!code) return undefined;
  if (code.length > 2) return code;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase());
  } catch {
    return code;
  }
}

const RANK_COLORS = ["text-[var(--th-text-muted)]", "text-[var(--th-text-muted)]", "text-[var(--th-text-muted)]"];

function SteamProfileStrip({
  profile,
  topGames,
  gamesOwned,
}: {
  profile: SteamProfile;
  topGames: SteamTopGame[];
  gamesOwned?: number;
}) {
  // "16 February 2020" / "February 15, 2020" -> "Feb 2020"
  const joined = profile.memberSince?.replace(/^\d{1,2} /, "").replace(/ \d{1,2},/, "");
  const statusDetail = profile.isOnline
    ? profile.statusText
    : profile.lastLogOff
      ? `offline · ${formatLastOnline(profile.lastLogOff)}`
      : profile.statusText;
  return (
    <div className="flex flex-col gap-4 border-b border-[var(--th-border-subtle)]/15 bg-[var(--th-surface-alt)]/30 px-4 py-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className="relative shrink-0">
          <span className="block rounded-full bg-[var(--th-accent)] p-[3px]">
            <Image
              src="/avatar.jpeg"
              alt=""
              width={144}
              height={144}
              sizes="64px"
              className="size-16 rounded-full border-2 border-[var(--th-surface)] object-cover bg-[var(--th-surface-alt)]"
            />
          </span>
          {profile.level !== undefined && (
            <span
              title={`Steam level ${profile.level}`}
              className="absolute -right-1.5 -bottom-1 flex size-6 items-center justify-center rounded-full border-2 border-[var(--th-accent)] bg-[var(--th-surface)] text-[0.6875rem] font-bold text-[var(--th-accent)] tabular-nums"
            >
              {profile.level}
            </span>
          )}
        </span>
        <div className="min-w-0">
          <a
            href={profile.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[1.25rem] leading-tight font-bold text-[var(--th-text)] hover:text-[var(--th-cyan)]"
          >
            {profile.personaName}{" "}
            <span className="align-middle text-[0.75rem] font-bold text-[var(--th-cyan)]">↗ steam</span>
          </a>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem] text-[var(--th-text-muted)]">
            {profile.location && regionName(profile.location) && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex w-[1.2em] justify-center text-[0.8125rem] text-[var(--th-text-muted)]">󰍅</span>
                {regionName(profile.location)}
              </span>
            )}
            {joined && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex w-[1.2em] justify-center text-[0.8125rem] text-[var(--th-text-muted)]">󰃬</span>
                {joined}
              </span>
            )}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.75rem]">
            <span className="inline-flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${profile.isOnline ? "bg-[var(--th-green)]" : "bg-[var(--th-red)]/70"}`} />
              <span className={`font-bold ${profile.isOnline ? "text-[var(--th-green)]" : "text-[var(--th-text-muted)]"}`}>
                {statusDetail}
              </span>
            </span>
            {gamesOwned !== undefined && (
              <span className="inline-flex items-center gap-1.5 text-[var(--th-text-muted)]">
                <span className="inline-flex w-[1.2em] justify-center text-[0.8125rem] text-[var(--th-text-muted)]">󰇛</span>
                <span className="font-bold text-[var(--th-text)] tabular-nums">{gamesOwned}</span> games
              </span>
            )}
          </p>
        </div>
      </div>
      {topGames.length > 0 && (
        <div className="shrink-0 border-t border-[var(--th-border-subtle)]/20 pt-3 sm:w-[240px] sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-[0.625rem] font-bold tracking-[0.18em] text-[var(--th-text-muted)]">
            <span className="text-[0.8125rem]">󰧖</span> MOST_PLAYED_
          </p>
          {topGames.map((game, i) => (
            <p key={game.appid} className="flex items-baseline gap-2 text-[0.75rem] leading-5">
              <span className={`font-bold tabular-nums ${RANK_COLORS[i] ?? "text-[var(--th-text-dim)]"}`}>#{i + 1}</span>
              <span className="max-w-[180px] truncate text-[var(--th-text-muted)]">{game.name}</span>
              <span className="shrink-0 text-[0.8125rem] font-bold text-[var(--th-text)] tabular-nums">
                {formatHours(game.playtimeMinutes)}
              </span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function PlaytimeStat({ game, featured = false }: { game: SteamGame; featured?: boolean }) {
  if (game.playtimeForeverMinutes === null) {
    return <span className="text-[0.6875rem] text-[var(--th-text-dim)]">playtime n/a</span>;
  }
  const hours =
    game.playtimeForeverMinutes < 60
      ? { value: String(game.playtimeForeverMinutes), unit: "m" }
      : { value: (game.playtimeForeverMinutes / 60).toFixed(1), unit: "h" };
  const color = featured ? "text-[var(--th-yellow)]" : "text-[var(--th-accent)]";
  return (
    <span className={`leading-none font-bold tabular-nums ${color}`}>
      <span className={featured ? "text-[2.5rem]" : "text-[1.5rem]"}>{hours.value}</span>
      <span className="ml-0.5 text-[0.875rem] opacity-70">{hours.unit}</span>
    </span>
  );
}

function AchievementBar({ game, reserveUnlockSpace = false }: { game: SteamGame; reserveUnlockSpace?: boolean }) {
  const pct = game.achievementsTotal > 0 ? Math.round((game.achievementsUnlocked / game.achievementsTotal) * 100) : 0;
  if (game.achievementsTotal === 0) {
    return <span className="text-[0.6875rem] text-[var(--th-text-dim)]">no achievements</span>;
  }
  return (
    <div>
      <div className="flex items-baseline gap-1.5 text-[0.75rem]">
        <span className="font-bold whitespace-nowrap text-[var(--th-text)] tabular-nums">
          {game.achievementsUnlocked}/{game.achievementsTotal}
        </span>
        <span className="whitespace-nowrap text-[var(--th-text-dim)]">achievements</span>
        <span className="ml-auto font-bold text-[var(--th-text)] tabular-nums">{pct}%</span>
      </div>
      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[var(--th-surface-alt)]">
        <span className="block h-full rounded-full bg-[var(--th-accent)]" style={{ width: `${pct}%` }} />
      </span>
      {game.recentAchievements.length > 0 ? (
        <p className="mt-1.5 truncate text-[0.6875rem] text-[var(--th-text-dim)]">
          <span className="text-[var(--th-accent)]">✦</span> {game.recentAchievements.join(" · ")}
        </p>
      ) : (
        reserveUnlockSpace && <p className="mt-1.5 h-4 text-[0.6875rem]" aria-hidden>{"\u00A0"}</p>
      )}
    </div>
  );
}

function FavouriteCard({ game }: { game: SteamGame }) {
  const [mainShot, ...thumbShots] = game.screenshots ?? [];
  const shotLink = (shot: NonNullable<typeof mainShot>) =>
    shot.link ?? `https://steamcommunity.com/app/${game.appid}/screenshots/`;
  return (
    <div className="flex flex-col gap-3 border-l-2 border-l-[var(--th-yellow)] bg-[var(--th-surface-alt)]/30 px-4 py-3 min-[640px]:flex-row min-[640px]:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`https://store.steampowered.com/app/${game.appid}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[1.0625rem] leading-tight font-bold text-[var(--th-text)] hover:text-[var(--th-cyan)]"
          >
            {game.name}
          </a>
          <span className="rounded-sm border border-[var(--th-yellow)]/40 bg-[var(--th-surface)] px-1.5 py-px text-[0.5625rem] font-bold text-[var(--th-yellow)]">
            ★ favourite
          </span>
        </div>
        <p className="text-[0.6875rem] text-[var(--th-text-dim)]">
          {game.lastPlayed && <>last played {game.lastPlayed}</>}
          {game.lastPlayed && game.playtimeForeverMinutes !== null && <>{" · "}</>}
          {game.playtimeForeverMinutes !== null && (
            <>
              <span className="font-bold text-[var(--th-yellow)] tabular-nums">{formatHours(game.playtimeForeverMinutes)}</span>{" "}
              played
            </>
          )}
        </p>
        <AchievementBar game={game} />
      </div>
      {mainShot && (
        <div
          className={`grid shrink-0 gap-1.5 min-[640px]:w-[248px] min-[640px]:aspect-[248/112] ${
            thumbShots.length > 0 ? "grid-cols-1 min-[640px]:grid-cols-[1fr_54px]" : "grid-cols-1"
          }`}
        >
          <a
            href={shotLink(mainShot)}
            target="_blank"
            rel="noopener noreferrer"
            title={mainShot.caption}
            className="relative block aspect-[16/9] min-h-0 min-w-0 overflow-hidden rounded-[4px] border border-[var(--th-border-subtle)]/30 bg-[var(--th-surface-alt)] min-[640px]:aspect-auto min-[640px]:h-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- local optimized WebP asset */}
            <img
              src={mainShot.url}
              alt={mainShot.caption ?? game.name}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            {mainShot.caption && (
              <span className="absolute bottom-1 left-1 max-w-[90%] truncate rounded-sm bg-black/55 px-1.5 py-px text-[0.5625rem] text-white/90 italic">
                {mainShot.caption}
              </span>
            )}
          </a>
          {thumbShots.length > 0 && (
            <div className="grid min-h-0 grid-cols-3 gap-1.5 min-[640px]:h-full min-[640px]:grid-cols-none min-[640px]:grid-rows-[repeat(3,minmax(0,1fr))]">
              {thumbShots.slice(0, 3).map((shot) => (
                <a
                  key={shot.url}
                  href={shotLink(shot)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={shot.caption}
                  className="relative block aspect-[16/9] min-h-0 overflow-hidden rounded-[3px] border border-[var(--th-border-subtle)]/30 bg-[var(--th-surface-alt)] min-[640px]:aspect-auto min-[640px]:h-full"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local optimized WebP asset */}
                  <img src={shot.url} alt={shot.caption ?? ""} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RecentGameCard({ game }: { game: SteamGame }) {
  return (
    <div className="flex min-w-0 items-stretch gap-3 overflow-hidden bg-[var(--th-bg)] p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- Steam CDN capsule, arbitrary appids */}
      <img
        src={game.capsuleUrl}
        alt=""
        loading="lazy"
        className="aspect-[460/215] w-[104px] shrink-0 self-center rounded-[3px] border border-[var(--th-border-subtle)]/30 object-cover bg-[var(--th-surface-alt)] sm:w-[128px]"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="min-w-0">
          <a
            href={`https://store.steampowered.com/app/${game.appid}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-[0.9375rem] leading-tight font-bold text-[var(--th-text)] hover:text-[var(--th-cyan)]"
            title={game.name}
          >
            {game.name}
          </a>
          <p className="h-4 text-[0.6875rem] whitespace-nowrap text-[var(--th-text-muted)]">
            {game.lastPlayed ? `last played ${game.lastPlayed}` : "\u00A0"}
          </p>
        </div>
        <div className="mt-auto pt-1.5">
          <AchievementBar game={game} reserveUnlockSpace />
        </div>
      </div>
      <div className="flex w-[68px] shrink-0 flex-col items-end justify-center border-l border-dashed border-[var(--th-border-subtle)]/30 pl-3">
        <PlaytimeStat game={game} />
        <span className="mt-1 text-[0.5rem] font-bold tracking-[0.18em] text-[var(--th-text-dim)]">HOURS</span>
        {game.playtime2WeeksMinutes > 0 && (
          <span className="mt-1.5 rounded-sm border border-[var(--th-cyan)]/40 px-1 py-px text-[0.5625rem] font-bold whitespace-nowrap text-[var(--th-cyan)] tabular-nums">
            +{formatHours(game.playtime2WeeksMinutes)} / 2wk
          </span>
        )}
      </div>
    </div>
  );
}

export function SteamWindowSkeleton() {
  return (
    <div className="w-full overflow-hidden rounded-[4px] border border-[var(--th-border)] bg-[var(--th-surface)] font-mono shadow-[3px_3px_0px_var(--th-shadow)]">
      <div className="flex items-center gap-2 border-b border-[var(--th-border-subtle)]/20 bg-[var(--th-surface-alt)] px-2.5 py-1.5 text-xs select-none">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-[var(--th-red)]/60" />
          <span className="size-3 rounded-full bg-[var(--th-yellow)]/60" />
          <span className="size-3 rounded-full bg-[var(--th-green)]/60" />
        </span>
        <span className="font-semibold text-[var(--th-accent)]">steam — recently played</span>
      </div>
      <div className="flex flex-col gap-3 bg-[var(--th-bg)] p-4 animate-pulse">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <div className="h-[52px] w-[110px] shrink-0 rounded bg-[var(--th-surface-alt)]/60" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-3 w-2/5 rounded bg-[var(--th-surface-alt)]/60" />
              <div className="h-2 w-3/5 rounded bg-[var(--th-surface-alt)]/40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export async function SteamWindowServer() {
  const data = await getSteamData();

  return (
    <WindowShell
      id="steam"
      title={`user@${SITE_CONFIG.username}: ~/steam — recently played`}
      shortTitle="STEAM"
      nerdIcon={"\uED29"}
      headerTitle={
        <>
          <span aria-hidden className="shrink-0 text-[0.9375rem] leading-none text-[var(--th-green)]">
            {"\uED29"}
          </span>
          <span className="text-[var(--th-green)] font-bold hidden sm:inline">steam</span>
          <span className="text-[var(--th-text-dim)] hidden sm:inline">·</span>
          <span className="text-[var(--th-accent)] font-semibold truncate">recently played games</span>
        </>
      }
      headerRight={
        <span className="hidden shrink-0 items-center gap-1.5 text-[0.5625rem] text-[var(--th-text-dim)] sm:flex">
          <Gamepad2 className="size-3.5" />
          <span>last 4 played</span>
        </span>
      }
      contentClassName="!p-0"
      expandedMaxHeight="max-h-[1600px]"
    >
      <div className="divide-y divide-[var(--th-border-subtle)]/15 bg-[var(--th-bg)] font-mono">
        {data.status === "ok" ? (
          <>
            {data.profile && <SteamProfileStrip profile={data.profile} topGames={data.topGames} gamesOwned={data.gamesOwned} />}
            {data.favourite && <FavouriteCard game={data.favourite} />}
            <div className="grid grid-cols-[minmax(0,1fr)] gap-px bg-[var(--th-border-subtle)]/15 sm:grid-cols-2">
              {data.games.map((game) => (
                <RecentGameCard key={game.appid} game={game} />
              ))}
            </div>
          </>
        ) : (
          <div className="px-4 py-4 text-[0.6875rem] leading-5 text-[var(--th-text-muted)]">
            {data.status === "unconfigured" ? (
              <>
                <p className="mb-1 font-bold text-[var(--th-yellow)]">Steam profile not configured</p>
                <p>
                  Set <code className="rounded bg-[var(--th-surface)] px-1 text-[var(--th-cyan)]">STEAM_ID</code> to a
                  17-digit SteamID64 in the environment. Optionally set{" "}
                  <code className="rounded bg-[var(--th-surface)] px-1 text-[var(--th-cyan)]">STEAM_API_KEY</code> (free at
                  steamcommunity.com/dev/apikey) for last-2-weeks playtime.
                </p>
              </>
            ) : (
              <p>Steam is unreachable right now. The games will be back once the API answers again.</p>
            )}
          </div>
        )}
      </div>
    </WindowShell>
  );
}
