export interface SteamScreenshot {
  url: string;
  link?: string;
  caption?: string;
}

export interface SteamGame {
  appid: number;
  name: string;
  capsuleUrl: string;
  screenshots?: SteamScreenshot[];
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

export interface AchievementsResult {
  unlocked: number;
  total: number;
  recent: string[];
  gameName?: string;
}
