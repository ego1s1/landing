import { getServerEnv } from "@/lib/env";
import { getApiAchievements, getOwnedSummary, getProfileViaApi, type OwnedSummary } from "@/lib/steam/api";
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
    playtime2WeeksMinutes: 0,
    lastPlayed,
    achievementsUnlocked: ach.unlocked,
    achievementsTotal: ach.total,
    recentAchievements: ach.recent,
  };
}

export async function getSteamData(): Promise<SteamData> {
  const { steamId, steamApiKey: apiKey } = getServerEnv();
  if (!steamId) return { status: "unconfigured" };

  const html = await fetchProfileHtml(steamId);
  if (!html) return { status: "error" };
  const seeds = parseRecentGamesFromProfile(html);
  if (seeds.length === 0) return { status: "error" };

  // The profile list is the true last-3-played ordering. The API only knows
  // games played in the last two weeks, so it enriches by appid instead of
  // driving the list (a game last played 3+ weeks ago would vanish).
  const [profileViaApi, owned] = await Promise.all([
    apiKey ? getProfileViaApi(steamId, apiKey) : Promise.resolve(null),
    apiKey ? getOwnedSummary(steamId, apiKey, FAVOURITE_APPID) : Promise.resolve(null),
  ]);
  const apiPlaytimes = owned?.playtimes ?? new Map();

  // With a key, the owned list ranked by last-played timestamp gives a true
  // top four. Without one, the profile page seeds (three games) stand in.
  const effectiveSeeds: KeylessGameSeed[] =
    owned && owned.recent.length > 0
      ? owned.recent.map((g) => ({
          appid: g.appid,
          htmlName: g.name,
          hoursOnRecord: g.playtimeForever / 60,
          lastPlayed: formatLastPlayed(g.lastPlayedUnix),
        }))
      : seeds;
  const profile = profileViaApi
    ? { ...profileViaApi, level: profileViaApi.level ?? (await getSteamLevel(html)) }
    : await getProfileViaXml(steamId, html);
  const favourite = await getFavouriteGame(steamId, apiKey, owned?.favouriteEntry);

  const games = await Promise.all(
    effectiveSeeds.map(async (seed) => {
      const ach = await getAchievements(steamId, apiKey, seed.appid);
      const unlocked = ach.unlocked === 0 && ach.total === 0 && seed.htmlAchievements ? seed.htmlAchievements.unlocked : ach.unlocked;
      const total = ach.total === 0 && seed.htmlAchievements ? seed.htmlAchievements.total : ach.total;
      const apiTimes = apiPlaytimes.get(seed.appid);
      return {
        appid: seed.appid,
        name: ach.gameName ?? seed.htmlName ?? `App ${seed.appid}`,
        capsuleUrl: capsuleUrl(seed.appid),
        playtimeForeverMinutes: apiTimes?.forever ?? Math.round(seed.hoursOnRecord * 60),
        playtime2WeeksMinutes: apiTimes?.twoWeeks ?? 0,
        lastPlayed: seed.lastPlayed,
        achievementsUnlocked: unlocked,
        achievementsTotal: total,
        recentAchievements: ach.recent,
      } satisfies SteamGame;
    }),
  );

  return { status: "ok", games, profile, favourite, topGames: owned?.top ?? [], gamesOwned: owned?.count };
}
