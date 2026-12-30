import { z } from "zod";
import { fetchJson } from "@/lib/server/http";
import type { AchievementsResult, SteamProfile, SteamTopGame } from "@/lib/steam/types";

export const STEAM_REVALIDATE_SECONDS = 300; // 5 minutes: playtimes, profiles, achievements
export const STEAM_SCHEMA_REVALIDATE_SECONDS = 86_400; // 24h: game schemas change rarely
export const STEAM_STORE_REVALIDATE_SECONDS = 86_400; // 24h: store capsules/names change rarely

const OwnedGamesSchema = z.object({
  response: z.object({
    game_count: z.number().int().min(0).optional(),
    games: z.array(
      z.object({
        appid: z.number().int().positive(),
        name: z.string().optional(),
        playtime_2weeks: z.number().int().min(0).optional(),
        playtime_forever: z.number().int().min(0),
        rtime_last_played: z.number().int().min(0).optional(),
      }),
    ),
  }),
});

const PlayerSummariesSchema = z.object({
  response: z.object({
    players: z.array(
      z.object({
        personaname: z.string(),
        avatarfull: z.string(),
        realname: z.string().optional(),
        loccountrycode: z.string().optional(),
        timecreated: z.number().int().min(0).optional(),
        personastate: z.number().int().min(0).optional(),
        lastlogoff: z.number().int().min(0).optional(),
      }),
    ),
  }),
});

const AchievementsSchema = z.object({
  playerstats: z.object({
    success: z.boolean(),
    achievements: z
      .array(
        z.object({
          apiname: z.string(),
          name: z.string().optional(),
          achieved: z.number().int().min(0).max(1),
          unlocktime: z.number().int().min(0).optional(),
        }),
      )
      .optional(),
  }),
});

const GameSchemaSchema = z.object({
  game: z.object({
    availableGameStats: z.object({
      achievements: z.array(z.object({ name: z.string(), displayName: z.string().optional() })).optional(),
    }),
  }),
});

const PERSONA_STATES: Record<number, string> = {
  0: "offline",
  1: "online",
  2: "busy",
  3: "away",
  4: "snooze",
  5: "looking to trade",
  6: "looking to play",
};

function methodUrl(interfaceAndMethod: string, version: number, apiKey: string, params: Record<string, string>): string {
  const qs = new URLSearchParams({ key: apiKey, ...params });
  return `https://api.steampowered.com/${interfaceAndMethod}/v${version}/?${qs}`;
}

// GetPlayerAchievements returns internal apinames only; the schema endpoint
// maps them to display names.
async function getAchievementNames(apiKey: string, appid: number): Promise<Map<string, string>> {
  const json = await fetchJson(methodUrl("ISteamUserStats/GetSchemaForGame", 2, apiKey, { appid: String(appid), l: "en" }), {
    revalidateSeconds: STEAM_SCHEMA_REVALIDATE_SECONDS,
  });
  const parsed = GameSchemaSchema.safeParse(json);
  const map = new Map<string, string>();
  if (parsed.success) {
    for (const a of parsed.data.game.availableGameStats.achievements ?? []) {
      map.set(a.name, a.displayName ?? a.name);
    }
  }
  return map;
}

export async function getApiAchievements(
  steamId: string,
  apiKey: string,
  appid: number,
): Promise<AchievementsResult | null> {
  const achJson = await fetchJson(
    methodUrl("ISteamUserStats/GetPlayerAchievements", 1, apiKey, { steamid: steamId, appid: String(appid) }),
    { revalidateSeconds: STEAM_REVALIDATE_SECONDS },
  );
  const parsedAch = AchievementsSchema.safeParse(achJson);
  if (!parsedAch.success || !parsedAch.data.playerstats.success) return null;
  const achievements = parsedAch.data.playerstats.achievements ?? [];
  const unlocked = achievements.filter((a) => a.achieved === 1);
  const names = unlocked.some((a) => a.name) ? null : await getAchievementNames(apiKey, appid);
  const recent = [...unlocked]
    .sort((a, b) => (b.unlocktime ?? 0) - (a.unlocktime ?? 0))
    .slice(0, 2)
    .map((a) => a.name ?? names?.get(a.apiname) ?? a.apiname);
  return { unlocked: unlocked.length, total: achievements.length, recent };
}

export interface OwnedSummary {
  count: number;
  top: SteamTopGame[];
  recent: { appid: number; name: string; playtimeForever: number; playtime2Weeks: number; lastPlayedUnix: number }[];
  playtimes: Map<number, { forever: number; twoWeeks: number }>;
  favouriteEntry?: { playtime_forever: number; rtime_last_played?: number };
}

export async function getOwnedSummary(steamId: string, apiKey: string, favouriteAppid: number): Promise<OwnedSummary | null> {
  const owned = await fetchJson(
    methodUrl("IPlayerService/GetOwnedGames", 1, apiKey, {
      steamid: steamId,
      include_appinfo: "1",
      include_played_free_games: "1",
    }),
    { revalidateSeconds: STEAM_REVALIDATE_SECONDS },
  );
  const parsed = OwnedGamesSchema.safeParse(owned);
  if (!parsed.success) return null;
  const games = parsed.data.response.games;
  const top = [...games]
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .slice(0, 3)
    .map((g) => ({ appid: g.appid, name: g.name ?? `App ${g.appid}`, playtimeMinutes: g.playtime_forever }));
  const fav = games.find((g) => g.appid === favouriteAppid);
  const recent = games
    .filter((g) => g.appid !== favouriteAppid && (g.rtime_last_played ?? 0) > 0)
    .sort((a, b) => (b.rtime_last_played ?? 0) - (a.rtime_last_played ?? 0))
    .slice(0, 4)
    .map((g) => ({
      appid: g.appid,
      name: g.name ?? `App ${g.appid}`,
      playtimeForever: g.playtime_forever,
      playtime2Weeks: g.playtime_2weeks ?? 0,
      lastPlayedUnix: g.rtime_last_played ?? 0,
    }));
  const playtimes = new Map(games.map((g) => [g.appid, { forever: g.playtime_forever, twoWeeks: g.playtime_2weeks ?? 0 }]));
  return { count: parsed.data.response.game_count ?? games.length, top, recent, playtimes, favouriteEntry: fav };
}

const RecentlyPlayedSchema = z.object({
  response: z.object({
    total_count: z.number().int().min(0).optional(),
    games: z
      .array(
        z.object({
          appid: z.number().int().positive(),
          name: z.string().optional(),
          playtime_2weeks: z.number().int().min(0).optional(),
          playtime_forever: z.number().int().min(0),
        }),
      )
      .optional(),
  }),
});

export interface RecentlyPlayedSummary {
  playtimes: Map<number, { forever: number; twoWeeks: number }>;
  recent: { appid: number; name: string; playtimeForever: number; playtime2Weeks: number }[];
}

// GetRecentlyPlayedGames is the API's own view of recent play (last two
// weeks, ordered by recent playtime). GetOwnedGames+rtime_last_played is
// the more complete ordering, so this mainly supplies authoritative
// playtime_2weeks values and a fallback recent list.
export async function getRecentlyPlayedGames(steamId: string, apiKey: string): Promise<RecentlyPlayedSummary | null> {
  const json = await fetchJson(
    methodUrl("IPlayerService/GetRecentlyPlayedGames", 1, apiKey, { steamid: steamId, count: "10" }),
    { revalidateSeconds: STEAM_REVALIDATE_SECONDS },
  );
  const parsed = RecentlyPlayedSchema.safeParse(json);
  if (!parsed.success) return null;
  const games = parsed.data.response.games ?? [];
  return {
    playtimes: new Map(games.map((g) => [g.appid, { forever: g.playtime_forever, twoWeeks: g.playtime_2weeks ?? 0 }])),
    recent: games.map((g) => ({
      appid: g.appid,
      name: g.name ?? `App ${g.appid}`,
      playtimeForever: g.playtime_forever,
      playtime2Weeks: g.playtime_2weeks ?? 0,
    })),
  };
}

const StoreDetailsSchema = z.record(
  z.string(),
  z.object({
    success: z.boolean(),
    data: z
      .object({
        name: z.string().optional(),
        header_image: z.string().optional(),
      })
      .optional(),
  }),
);

export interface StoreDetails {
  name?: string;
  capsuleUrl?: string;
}

// Store appdetails gives the canonical game name and current capsule URL
// (games get renamed/repackaged; the CDN appid pattern cannot know that).
// Steam currently 400s on comma-batched appids, so fetch per appid in
// parallel; each response is long-cached in the Data Cache.
export async function getStoreDetails(appids: number[]): Promise<Map<number, StoreDetails>> {
  const entries = await Promise.all(
    [...new Set(appids)].map(async (appid) => {
      const qs = new URLSearchParams({ appids: String(appid), cc: "US", l: "en" });
      const json = await fetchJson(`https://store.steampowered.com/api/appdetails?${qs}`, {
        revalidateSeconds: STEAM_STORE_REVALIDATE_SECONDS,
      });
      const parsed = StoreDetailsSchema.safeParse(json);
      const entry = parsed.success ? parsed.data[String(appid)] : undefined;
      if (!entry?.success || !entry.data) return null;
      return [appid, { name: entry.data.name, capsuleUrl: entry.data.header_image }] as const;
    }),
  );
  return new Map(entries.filter((e) => e !== null));
}

export async function getProfileViaApi(steamId: string, apiKey: string): Promise<SteamProfile | null> {
  const json = await fetchJson(methodUrl("ISteamUser/GetPlayerSummaries", 2, apiKey, { steamids: steamId }), {
    revalidateSeconds: STEAM_REVALIDATE_SECONDS,
  });
  const parsed = PlayerSummariesSchema.safeParse(json);
  const player = parsed.success ? parsed.data.response.players[0] : undefined;
  if (!player) return null;
  const state = player.personastate ?? 0;
  return {
    personaName: player.personaname,
    avatarUrl: player.avatarfull,
    realName: player.realname?.trim() || undefined,
    location: player.loccountrycode || undefined,
    memberSince: player.timecreated
      ? new Date(player.timecreated * 1000).toLocaleDateString("en-GB", { month: "long", day: "numeric", year: "numeric" })
      : undefined,
    profileUrl: `https://steamcommunity.com/profiles/${steamId}`,
    statusText: PERSONA_STATES[state] ?? "offline",
    isOnline: state !== 0,
    lastLogOff: player.lastlogoff || undefined,
  };
}
