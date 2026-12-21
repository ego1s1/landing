import { z } from "zod";

// Validated server environment, parsed once. Importing this in client code
// throws, so secrets cannot leak into the browser bundle by accident.

export interface ServerEnv {
  /** 17-digit SteamID64, or null when STEAM_ID is set but invalid. */
  steamId: string | null;
  steamApiKey?: string;
}

const DEFAULT_STEAM_ID = "76561199027092465";

const EnvSchema = z.object({
  STEAM_ID: z.string().regex(/^\d{17}$/).optional(),
  STEAM_API_KEY: z.string().min(1).optional(),
});

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must not be called from client code");
  }
  const rawSteamId = process.env.STEAM_ID;
  const parsed = EnvSchema.safeParse(process.env);
  cached = {
    steamId: rawSteamId === undefined ? DEFAULT_STEAM_ID : parsed.success ? (parsed.data.STEAM_ID ?? null) : null,
    steamApiKey: parsed.success ? parsed.data.STEAM_API_KEY : undefined,
  };
  return cached;
}
