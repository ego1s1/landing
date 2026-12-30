import { getServerEnv } from "@/lib/env";
import { FAVOURITE_SCREENSHOTS } from "@/lib/steam/favourite-screenshots";
import {
  getApiAchievements,
  getOwnedSummary,
  getProfileViaApi,
  getRecentlyPlayedGames,
  getStoreDetails,
  type OwnedSummary,
} from "@/lib/steam/api";
import {
  fetchProfileHtml,
  getAchievementsViaXml,
  getProfileViaXml,
  getSteamLevel,
  parseRecentGamesFromProfile,
  type KeylessGameSeed,
} from "@/lib/steam/keyless";
import type { AchievementsResult, SteamData, SteamGame } from "@/lib/steam/types";

export type { SteamData, SteamGame, SteamProfile, SteamTopGame } from "@/lib/steam/types";

const FAVOURITE_APPID = 292030; // The Witcher 3: Wild Hunt

function capsuleUrl(appid: number): string {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/header.jpg`;
}

async function getAchievements(
  steamId: string,
  apiKey: string | undefined,
  appid: number,
): Promise<AchievementsResult> {
  if (apiKey) {
    const viaApi = await getApiAchievements(steamId, apiKey, appid);
    if (viaApi) return viaApi;
  }
  return getAchievementsViaXml(steamId, appid);
}

function formatLastPlayed(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  const base = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return date.getFullYear() === new Date().getFullYear()
    ? base
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

async function getFavouriteGame(
  steamId: string,
  apiKey: string | undefined,
  favouriteEntry?: OwnedSummary["favouriteEntry"],
  playtime2WeeksMinutes = 0,
): Promise<SteamGame | null> {
  let playtimeForeverMinutes: number | null = null;
  let lastPlayed: string | undefined;
  const entry = favouriteEntry ?? (apiKey ? (await getOwnedSummary(steamId, apiKey, FAVOURITE_APPID))?.favouriteEntry : undefined);
  if (entry) {
    playtimeForeverMinutes = entry.playtime_forever;
    if (entry.rtime_last_played) {
      lastPlayed = new Date(entry.rtime_last_played * 1000).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  }
  const ach = await getAchievements(steamId, apiKey, FAVOURITE_APPID);
  return {
    appid: FAVOURITE_APPID,
    name: ach.gameName ?? "The Witcher 3: Wild Hunt",
    capsuleUrl: capsuleUrl(FAVOURITE_APPID),
    playtimeForeverMinutes,
    playtime2WeeksMinutes,
    lastPlayed,
    achievementsUnlocked: ach.unlocked,
    achievementsTotal: ach.total,
    recentAchievements: ach.recent,
  };
}

export async function getSteamData(): Promise<SteamData> {
  const { steamId, steamApiKey: apiKey } = getServerEnv();
  if (!steamId) return { status: "unconfigured" };

  // API-first, all in parallel. The Web API (api.steampowered.com) is not
  // subject to the profile page's bot rate-limiting, so nothing gates on
  // the HTML scrape anymore: it is only a fallback (keyless mode, and the
  // retired-in-API profile level badge).
  const [profileViaApi, owned, recentlyPlayed, html] = await Promise.all([
    apiKey ? getProfileViaApi(steamId, apiKey) : Promise.resolve(null),
    apiKey ? getOwnedSummary(steamId, apiKey, FAVOURITE_APPID) : Promise.resolve(null),
    apiKey ? getRecentlyPlayedGames(steamId, apiKey) : Promise.resolve(null),
    fetchProfileHtml(steamId),
  ]);
  const seeds = html ? parseRecentGamesFromProfile(html) : [];

  // Recent-list sources, most authoritative first:
  // 1. GetOwnedGames ranked by rtime_last_played — true last-played order
  //    for every owned game, not just the last two weeks.
  // 2. GetRecentlyPlayedGames — last-two-weeks list from the API itself.
  // 3. Profile-page scrape — keyless fallback (three games).
  const effectiveSeeds: KeylessGameSeed[] =
    owned && owned.recent.length > 0
      ? owned.recent.map((g) => ({
          appid: g.appid,
          htmlName: g.name,
          hoursOnRecord: g.playtimeForever / 60,
          lastPlayed: formatLastPlayed(g.lastPlayedUnix),
        }))
      : recentlyPlayed && recentlyPlayed.recent.length > 0
        ? recentlyPlayed.recent.slice(0, 4).map((g) => ({
            appid: g.appid,
            htmlName: g.name,
            hoursOnRecord: g.playtimeForever / 60,
          }))
        : seeds;
  if (effectiveSeeds.length === 0) return { status: "error" };

  // GetOwnedGames omits playtime_2weeks for games idle >2 weeks and
  // GetRecentlyPlayedGames is authoritative for the recent window;
  // merge recent-window values over owned values by appid.
  const apiPlaytimes = new Map(owned?.playtimes ?? []);
  for (const [appid, times] of recentlyPlayed?.playtimes ?? []) {
    apiPlaytimes.set(appid, times);
  }

  const profile = profileViaApi
    ? { ...profileViaApi, level: profileViaApi.level ?? (await getSteamLevel(html)) }
    : await getProfileViaXml(steamId, html);
  const favourite = await getFavouriteGame(
    steamId,
    apiKey,
    owned?.favouriteEntry,
    apiPlaytimes.get(FAVOURITE_APPID)?.twoWeeks ?? 0,
  );

  const storeDetails = await getStoreDetails([FAVOURITE_APPID, ...effectiveSeeds.map((s) => s.appid)]);

  const games = await Promise.all(
    effectiveSeeds.map(async (seed) => {
      const ach = await getAchievements(steamId, apiKey, seed.appid);
      const unlocked = ach.unlocked === 0 && ach.total === 0 && seed.htmlAchievements ? seed.htmlAchievements.unlocked : ach.unlocked;
      const total = ach.total === 0 && seed.htmlAchievements ? seed.htmlAchievements.total : ach.total;
      const apiTimes = apiPlaytimes.get(seed.appid);
      const store = storeDetails.get(seed.appid);
      return {
        appid: seed.appid,
        name: store?.name ?? ach.gameName ?? seed.htmlName ?? `App ${seed.appid}`,
        capsuleUrl: store?.capsuleUrl ?? capsuleUrl(seed.appid),
        playtimeForeverMinutes: apiTimes?.forever ?? Math.round(seed.hoursOnRecord * 60),
        playtime2WeeksMinutes: apiTimes?.twoWeeks ?? 0,
        lastPlayed: seed.lastPlayed,
        achievementsUnlocked: unlocked,
        achievementsTotal: total,
        recentAchievements: ach.recent,
      } satisfies SteamGame;
    }),
  );

  if (favourite) {
    const store = storeDetails.get(FAVOURITE_APPID);
    if (store?.name) favourite.name = store.name;
    if (store?.capsuleUrl) favourite.capsuleUrl = store.capsuleUrl;
    // Frozen local assets (see favourite-screenshots.ts); the capsule
    // guarantees imagery even if that list is ever emptied.
    favourite.screenshots = FAVOURITE_SCREENSHOTS.length > 0 ? [...FAVOURITE_SCREENSHOTS] : [{ url: favourite.capsuleUrl }];
  }

  return { status: "ok", games, profile, favourite, topGames: owned?.top ?? [], gamesOwned: owned?.count };
}
