import { fetchText } from "@/lib/server/http";
import { STEAM_REVALIDATE_SECONDS } from "@/lib/steam/api";
import type { AchievementsResult, SteamProfile } from "@/lib/steam/types";

const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36";

export function stripCdata(value: string | undefined): string {
  return (value ?? "").replace("<![CDATA[", "").replace("]]>", "").trim();
}

export function xmlField(xml: string, tag: string): string | undefined {
  const value = stripCdata(xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1]);
  return value === "" ? undefined : value;
}

export interface KeylessGameSeed {
  appid: number;
  htmlName?: string;
  hoursOnRecord: number;
  lastPlayed?: string;
  htmlAchievements?: { unlocked: number; total: number };
}

// The public profile page marks its three most recent games up with
// "recent_game_content" blocks: capsule image (appid in the URL), hours on
// record, last played date, and an "x / y Achievements" line when the game
// has achievements.
export function parseRecentGamesFromProfile(html: string): KeylessGameSeed[] {
  const seeds: KeylessGameSeed[] = [];
  for (const block of html.split("recent_game_content").slice(1, 4)) {
    const appidMatch = block.match(/\/apps\/(\d+)\/capsule_184x69/);
    const hoursMatch = block.match(/([\d,.]+)\s*hrs on record/);
    if (!appidMatch || !hoursMatch) continue;
    const lastPlayedMatch = block.match(/last played on ([^<]+)</);
    const achMatch = block.match(/(\d+)\s*\/\s*(\d+)\s*Achievements/);
    seeds.push({
      appid: Number(appidMatch[1]),
      htmlName: block.match(/class="game_name"><a[^>]*>([^<]+)<\/a>/)?.[1]?.trim(),
      hoursOnRecord: parseFloat(hoursMatch[1].replace(",", "")),
      lastPlayed: lastPlayedMatch?.[1]?.trim().replace(/\s+/g, " "),
      htmlAchievements: achMatch ? { unlocked: Number(achMatch[1]), total: Number(achMatch[2]) } : undefined,
    });
  }
  return seeds;
}

export async function fetchProfileHtml(steamId: string): Promise<string | null> {
  return fetchText(`https://steamcommunity.com/profiles/${steamId}`, {
    headers: { "User-Agent": USER_AGENT },
    revalidateSeconds: STEAM_REVALIDATE_SECONDS,
  });
}

// Per-game stats XML: every <achievement> has a name; unlocked ones carry
// an <unlockTimestamp>. Locked ones have neither timestamp nor achieved=1.
export function parseAchievementsXml(xml: string): AchievementsResult {
  const unlocked: { name: string; unlocktime: number }[] = [];
  let total = 0;
  for (const match of xml.matchAll(/<achievement[^>]*>([\s\S]*?)<\/achievement>/g)) {
    total++;
    const body = match[1];
    const ts = body.match(/<unlockTimestamp>(\d+)<\/unlockTimestamp>/)?.[1];
    if (!ts) continue;
    const name = stripCdata(body.match(/<name>([\s\S]*?)<\/name>/)?.[1]);
    if (name) unlocked.push({ name, unlocktime: Number(ts) });
  }
  unlocked.sort((a, b) => b.unlocktime - a.unlocktime);
  return {
    unlocked: unlocked.length,
    total,
    recent: unlocked.slice(0, 2).map((a) => a.name),
    gameName: xmlField(xml, "gameName"),
  };
}

export async function getAchievementsViaXml(steamId: string, appid: number): Promise<AchievementsResult> {
  const xml = await fetchText(`https://steamcommunity.com/profiles/${steamId}/stats/${appid}/?xml=1`, {
    headers: { "User-Agent": USER_AGENT },
    revalidateSeconds: STEAM_REVALIDATE_SECONDS,
  });
  return xml ? parseAchievementsXml(xml) : { unlocked: 0, total: 0, recent: [] };
}

// The GetPlayerLevel API method was retired; the level badge number still
// renders in the profile header HTML (first friendPlayerLevelNum is the
// profile owner, later ones belong to friends listed on the page).
export async function getSteamLevel(html: string | null): Promise<number | undefined> {
  const match = html?.match(/friendPlayerLevelNum">(\d+)</);
  return match ? Number(match[1]) : undefined;
}

export async function getProfileViaXml(steamId: string, profileHtml: string | null): Promise<SteamProfile | null> {
  const xml = await fetchText(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, {
    headers: { "User-Agent": USER_AGENT },
    revalidateSeconds: STEAM_REVALIDATE_SECONDS,
  });
  if (!xml) return null;
  const personaName = xmlField(xml, "steamID");
  const avatarUrl = xmlField(xml, "avatarFull");
  if (!personaName || !avatarUrl) return null;
  const onlineState = xmlField(xml, "onlineState");
  return {
    personaName,
    avatarUrl,
    realName: xmlField(xml, "realname"),
    location: xmlField(xml, "location"),
    memberSince: xmlField(xml, "memberSince"),
    profileUrl: `https://steamcommunity.com/profiles/${steamId}`,
    statusText: xmlField(xml, "stateMessage") ?? onlineState ?? "offline",
    isOnline: onlineState === "online",
    level: await getSteamLevel(profileHtml),
  };
}
