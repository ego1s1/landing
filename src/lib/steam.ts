import { z } from "zod";

// Steam data, server-only. Two sources, best first:
// 1. Official Web API when STEAM_API_KEY is set (free key from
//    https://steamcommunity.com/dev/apikey).
// 2. Keyless: the public profile page embeds the 3 most recent games, and
//    each game's stats XML carries its achievements. No key needed, but
//    no last-2-weeks playtime either.
// STEAM_ID (17-digit SteamID64) overrides the default profile.

export interface SteamGame {
  appid: number;
  name: string;
  capsuleUrl: string;
  playtimeForeverMinutes: number | null;
  playtime2WeeksMinutes: number;
  lastPlayed?: string;
  achievementsUnlocked: number;
  achievementsTotal: number;
  recentAchievements: string[];
}

export interface SteamProfile {
  personaName: string;
  avatarUrl: string;
  realName?: string;
  location?: string;
  memberSince?: string;
  profileUrl: string;
  statusText: string;
  isOnline: boolean;
  lastLogOff?: number;
  level?: number;
}

export interface SteamTopGame {
  appid: number;
  name: string;
  playtimeMinutes: number;
}

export type SteamData =
  | {
      status: "ok";
      games: SteamGame[];
      profile: SteamProfile | null;
      favourite: SteamGame | null;
      topGames: SteamTopGame[];
      gamesOwned?: number;
    }
  | { status: "unconfigured" }
  | { status: "error" };

const STEAM_REVALIDATE_SECONDS = 300; // 5 minutes
const DEFAULT_STEAM_ID = "76561199027092465";
const FAVOURITE_APPID = 292030; // The Witcher 3: Wild Hunt
const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36";

const RecentGamesSchema = z.object({
  response: z.object({
    games: z.array(
      z.object({
        appid: z.number().int().positive(),
        name: z.string(),
        playtime_2weeks: z.number().int().min(0).optional(),
        playtime_forever: z.number().int().min(0),
      }),
    ),
  }),
});

const OwnedGamesSchema = z.object({
  response: z.object({
    game_count: z.number().int().min(0).optional(),
    games: z.array(
      z.object({
        appid: z.number().int().positive(),
        name: z.string().optional(),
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

async function fetchText(url: string, headers: Record<string, string> = {}): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
      next: { revalidate: STEAM_REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const text = await fetchText(url, { Accept: "application/json" });
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function capsuleUrl(appid: number): string {
  return `https://cdn.akamai.steamstatic.com/steam/apps/${appid}/header.jpg`;
}

function stripCdata(value: string | undefined): string {
  return (value ?? "").replace("<![CDATA[", "").replace("]]>", "").trim();
}

function xmlField(xml: string, tag: string): string | undefined {
  const value = stripCdata(xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1]);
  return value === "" ? undefined : value;
}

// GetPlayerAchievements returns internal apinames only; the schema endpoint
// maps them to display names.
async function getAchievementNames(apiKey: string, appid: number): Promise<Map<string, string>> {
  const json = await fetchJson(
    `https://api.steampowered.com/ISteamUserStats/GetSchemaForGame/v2/?key=${apiKey}&appid=${appid}&l=en`,
  );
  const parsed = GameSchemaSchema.safeParse(json);
  const map = new Map<string, string>();
  if (parsed.success) {
    for (const a of parsed.data.game.availableGameStats.achievements ?? []) {
      map.set(a.name, a.displayName ?? a.name);
    }
  }
  return map;
}

interface AchievementsResult {
  unlocked: number;
  total: number;
  recent: string[];
  gameName?: string;
}

async function getApiAchievements(
  steamId: string,
  apiKey: string,
  appid: number,
): Promise<AchievementsResult | null> {
  const achJson = await fetchJson(
    `https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/?key=${apiKey}&steamid=${steamId}&appid=${appid}`,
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

// Per-game stats XML: every <achievement> has a name; unlocked ones carry
// an <unlockTimestamp>. Locked ones have neither timestamp nor achieved=1.
function parseAchievementsXml(xml: string): AchievementsResult {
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

async function getAchievements(
  steamId: string,
  apiKey: string | undefined,
  appid: number,
): Promise<AchievementsResult> {
  if (apiKey) {
    const viaApi = await getApiAchievements(steamId, apiKey, appid);
    if (viaApi) return viaApi;
  }
  const xml = await fetchText(`https://steamcommunity.com/profiles/${steamId}/stats/${appid}/?xml=1`, {
    "User-Agent": USER_AGENT,
  });
  return xml ? parseAchievementsXml(xml) : { unlocked: 0, total: 0, recent: [] };
}

interface KeylessGameSeed {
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
function parseRecentGamesFromProfile(html: string): KeylessGameSeed[] {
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

async function getApiRecentPlaytimes(
  steamId: string,
  apiKey: string,
): Promise<Map<number, { forever: number; twoWeeks: number }>> {
  const map = new Map<number, { forever: number; twoWeeks: number }>();
  const recent = await fetchJson(
    `https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=${apiKey}&steamid=${steamId}&count=10`,
  );
  const parsed = RecentGamesSchema.safeParse(recent);
  if (!parsed.success) return map;
  for (const g of parsed.data.response.games) {
    map.set(g.appid, { forever: g.playtime_forever, twoWeeks: g.playtime_2weeks ?? 0 });
  }
  return map;
}

async function getProfile(steamId: string, apiKey: string | undefined): Promise<SteamProfile | null> {
  const profileUrl = `https://steamcommunity.com/profiles/${steamId}`;
  if (apiKey) {
    const json = await fetchJson(
      `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${apiKey}&steamids=${steamId}`,
    );
    const parsed = PlayerSummariesSchema.safeParse(json);
    const player = parsed.success ? parsed.data.response.players[0] : undefined;
    if (player) {
      const level = await getSteamLevel(steamId);
      const state = player.personastate ?? 0;
      return {
        personaName: player.personaname,
        avatarUrl: player.avatarfull,
        realName: player.realname?.trim() || undefined,
        location: player.loccountrycode || undefined,
        memberSince: player.timecreated
          ? new Date(player.timecreated * 1000).toLocaleDateString("en-GB", { month: "long", day: "numeric", year: "numeric" })
          : undefined,
        profileUrl,
        statusText: PERSONA_STATES[state] ?? "offline",
        isOnline: state !== 0,
        lastLogOff: player.lastlogoff || undefined,
        level,
      };
    }
  }
  const xml = await fetchText(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, {
    "User-Agent": USER_AGENT,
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
    profileUrl,
    statusText: xmlField(xml, "stateMessage") ?? onlineState ?? "offline",
    isOnline: onlineState === "online",
    level: await getSteamLevel(steamId),
  };
}

interface OwnedSummary {
  count: number;
  top: SteamTopGame[];
  favouriteEntry?: { playtime_forever: number; rtime_last_played?: number };
}

async function getOwnedSummary(steamId: string, apiKey: string): Promise<OwnedSummary | null> {
  const owned = await fetchJson(
    `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${apiKey}&steamid=${steamId}&include_appinfo=1`,
  );
  const parsed = OwnedGamesSchema.safeParse(owned);
  if (!parsed.success) return null;
  const games = parsed.data.response.games;
  const top = [...games]
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .slice(0, 3)
    .map((g) => ({ appid: g.appid, name: g.name ?? `App ${g.appid}`, playtimeMinutes: g.playtime_forever }));
  const fav = games.find((g) => g.appid === FAVOURITE_APPID);
  return { count: parsed.data.response.game_count ?? games.length, top, favouriteEntry: fav };
}

// The GetPlayerLevel API method was retired; the level badge number still
// renders in the profile header HTML (first friendPlayerLevelNum is the
// profile owner, later ones belong to friends listed on the page).
async function getSteamLevel(steamId: string): Promise<number | undefined> {
  const html = await fetchText(`https://steamcommunity.com/profiles/${steamId}`, { "User-Agent": USER_AGENT });
  const match = html?.match(/friendPlayerLevelNum">(\d+)</);
  return match ? Number(match[1]) : undefined;
}

const PERSONA_STATES: Record<number, string> = {
  0: "offline",
  1: "online",
  2: "busy",
  3: "away",
  4: "snooze",
  5: "looking to trade",
  6: "looking to play",
};

async function getFavouriteGame(
  steamId: string,
  apiKey: string | undefined,
  favouriteEntry?: OwnedSummary["favouriteEntry"],
): Promise<SteamGame | null> {
  let playtimeForeverMinutes: number | null = null;
  let lastPlayed: string | undefined;
  if (favouriteEntry) {
    playtimeForeverMinutes = favouriteEntry.playtime_forever;
    if (favouriteEntry.rtime_last_played) {
      lastPlayed = new Date(favouriteEntry.rtime_last_played * 1000).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  } else if (apiKey) {
    const owned = await fetchJson(
      `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${apiKey}&steamid=${steamId}&include_appinfo=0`,
    );
    const parsed = OwnedGamesSchema.safeParse(owned);
    const entry = parsed.success ? parsed.data.response.games.find((g) => g.appid === FAVOURITE_APPID) : undefined;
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
  const steamId = process.env.STEAM_ID ?? DEFAULT_STEAM_ID;
  if (!/^\d{17}$/.test(steamId)) return { status: "unconfigured" };
  const apiKey = process.env.STEAM_API_KEY || undefined;

  const html = await fetchText(`https://steamcommunity.com/profiles/${steamId}`, { "User-Agent": USER_AGENT });
  if (!html) return { status: "error" };
  const seeds = parseRecentGamesFromProfile(html);
  if (seeds.length === 0) return { status: "error" };

  // The profile list is the true last-3-played ordering. The API only knows
  // games played in the last two weeks, so it enriches by appid instead of
  // driving the list (a game last played 3+ weeks ago would vanish).
  const [apiPlaytimes, profile, owned] = await Promise.all([
    apiKey ? getApiRecentPlaytimes(steamId, apiKey) : Promise.resolve(new Map()),
    getProfile(steamId, apiKey),
    apiKey ? getOwnedSummary(steamId, apiKey) : Promise.resolve(null),
  ]);
  const favourite = await getFavouriteGame(steamId, apiKey, owned?.favouriteEntry);

  const games = await Promise.all(
    seeds.map(async (seed) => {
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
