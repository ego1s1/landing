"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { SITE_CONFIG } from "@/lib/site";
import { DEFAULT_THEME, findTheme, type Theme, type ThemeColors } from "@/lib/themes";

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface ThemeContextType {
  theme: Theme;
  setThemeById: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

const STORAGE_KEY = SITE_CONFIG.themeStorageKey;
const COOKIE_MAX_AGE = 31536000;
const THEME_VARS = [
  ["--th-bg", "background"],
  ["--th-surface", "surface"],
  ["--th-surface-alt", "surfaceAlt"],
  ["--th-border", "border"],
  ["--th-border-subtle", "borderSubtle"],
  ["--th-text", "text"],
  ["--th-text-muted", "textMuted"],
  ["--th-text-dim", "textDim"],
  ["--th-accent", "accent"],
  ["--th-cyan", "accentCyan"],
  ["--th-purple", "accentPurple"],
  ["--th-green", "accentGreen"],
  ["--th-yellow", "accentYellow"],
  ["--th-red", "accentRed"],
  ["--th-dot", "dotGrid"],
  ["--th-shadow", "shadow"],
] as const satisfies readonly (readonly [string, keyof ThemeColors])[];

/** Apply CSS custom properties to <html> for fluid transitions */
function applyThemeVars(colors: ThemeColors) {
  const root = document.documentElement;
  for (const [name, key] of THEME_VARS) {
    root.style.setProperty(name, colors[key]);
  }
}

function readCookieThemeId(): string | null {
  const cookieMatch = document.cookie.match(new RegExp("(?:^|; )" + STORAGE_KEY + "=([^;]*)"));
  return cookieMatch ? decodeURIComponent(cookieMatch[1]) : null;
}

function writeThemeCookie(id: string) {
  document.cookie = `${STORAGE_KEY}=${encodeURIComponent(id)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

function syncDataset(theme: Theme) {
  document.documentElement.dataset.theme = theme.id;
  document.documentElement.dataset.wallpaper = theme.wallpaper || "";
}

/** Dataset (inline script / SSR cookie) first, then cookie, then localStorage. */
function readInitialTheme(): Theme {
  if (typeof document === "undefined") return DEFAULT_THEME;
  try {
    return (
      findTheme(document.documentElement.dataset.theme) ??
      findTheme(readCookieThemeId()) ??
      findTheme(localStorage.getItem(STORAGE_KEY)) ??
      DEFAULT_THEME
    );
  } catch {
    return DEFAULT_THEME;
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  // On mount, ensure the persisted theme is applied and heal a missing cookie.
  // Reads the persisted candidate itself instead of closing over `theme`, so
  // this stays a mount-only effect with no stale-state dependency.
  useEffect(() => {
    let target = findTheme(document.documentElement.dataset.theme) ?? DEFAULT_THEME;
    try {
      const cookieVal = readCookieThemeId();
      const saved = localStorage.getItem(STORAGE_KEY);
      const found =
        findTheme(document.documentElement.dataset.theme) ?? findTheme(cookieVal) ?? findTheme(saved);
      if (found) target = found;
      setTheme(target);
      applyThemeVars(target.colors);
      // Heal cookie if missing but localStorage has it
      if (saved && !cookieVal) writeThemeCookie(saved);
      syncDataset(target);
    } catch {
      // SecurityError in private mode or quota — fall back to default without crashing
      applyThemeVars(target.colors);
    }
  }, []);

  // Sync across tabs. Separate effect so the listener is always registered
  // (the previous combined effect returned early before adding it).
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      const found = findTheme(e.newValue);
      if (!found) return;
      setTheme(found);
      applyThemeVars(found.colors);
      try {
        writeThemeCookie(e.newValue);
        syncDataset(found);
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const applyTheme = useCallback((found: Theme) => {
    setTheme(found);
    applyThemeVars(found.colors);
    try {
      localStorage.setItem(STORAGE_KEY, found.id);
      syncDataset(found);
      // Cookie for SSR — so next request's server renders correct theme without flash
      writeThemeCookie(found.id);
    } catch {
      // QuotaExceededError or SecurityError — ignore, theme still applies for session
    }
  }, []);


  const setThemeById = useCallback(
    (id: string) => {
      const found = findTheme(id);
      if (!found || found.id === theme.id) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduceMotion && typeof document.startViewTransition === "function") {
        // Modern smooth switch: the browser crossfades snapshot layers
        // (styled in globals.css) around the variable swap. Unsupported
        // browsers fall through to the instant path below.
        document.startViewTransition(() => applyTheme(found));
      } else {
        applyTheme(found);
      }
    },
    [applyTheme, theme.id],
  );

  const value = useMemo(() => ({ theme, setThemeById }), [theme, setThemeById]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
