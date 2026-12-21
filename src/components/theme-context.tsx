"use client";

import React, { createContext, useContext, useEffect, useRef, useState, useCallback, useMemo } from "react";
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

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return Number.isNaN(n) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Fractal value noise in 0..1, sampled at canvas resolution. Used twice by
// the dissolve: once as the reveal threshold field, once as color shading.
function makeNoiseField(w: number, h: number, seed: number): Float32Array {
  const rand = (ix: number, iy: number) => {
    const x = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const lattice = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = rand(ix, iy);
    const b = rand(ix + 1, iy);
    const c = rand(ix, iy + 1);
    const d = rand(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const out = new Float32Array(w * h);
  const octaves = [6, 12, 24, 48];
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let v = 0;
      let amp = 0.55;
      for (const cells of octaves) {
        v += amp * lattice((x / w) * cells, (y / h) * cells);
        amp *= 0.55;
      }
      out[y * w + x] = v;
    }
  }
  // Octave amplitudes sum to ~1.18, so clamp scale into 0..1.
  let max = 0;
  for (const v of out) if (v > max) max = v;
  if (max > 0) for (let i = 0; i < out.length; i++) out[i] /= max;
  return out;
}

const DISSOLVE_MS = 650;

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

  // Theme-switch dissolve: a low-res canvas of fractal noise sweeps over the
  // page in the new theme's surface color, the variables swap at the fully
  // covered midpoint, then the noise recedes and reveals the new theme.
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dissolvingRef = useRef<Theme | null>(null);
  const [dissolveTarget, setDissolveTarget] = useState<Theme | null>(null);

  useEffect(() => {
    dissolvingRef.current = dissolveTarget;
    if (!dissolveTarget) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scale = 3;
    const w = Math.max(1, Math.ceil(window.innerWidth / scale));
    const h = Math.max(1, Math.ceil(window.innerHeight / scale));
    canvas.width = w;
    canvas.height = h;

    const field = makeNoiseField(w, h, 7);
    const shade = makeNoiseField(w, h, 23);
    const surface = hexToRgb(dissolveTarget.colors.surface);
    const bg = hexToRgb(dissolveTarget.colors.background);
    const accent = hexToRgb(dissolveTarget.colors.accent);
    const frame = ctx.createImageData(w, h);
    const px = frame.data;
    let swapped = false;
    let raf = 0;
    const start = performance.now();

    const draw = (cover: number, revealing: boolean) => {
      const boundary = revealing ? 1 - cover : cover;
      for (let i = 0; i < w * h; i++) {
        const n = field[i];
        const visible = revealing ? n > boundary : n <= boundary;
        const o = i * 4;
        if (!visible) {
          px[o + 3] = 0;
          continue;
        }
        const edge = Math.abs(n - boundary) < 0.035;
        const accentMix = edge ? 0.45 : shade[i] * 0.3;
        px[o] = (surface[0] + (bg[0] - surface[0]) * shade[i] * 0.5) * (1 - accentMix) + accent[0] * accentMix;
        px[o + 1] = (surface[1] + (bg[1] - surface[1]) * shade[i] * 0.5) * (1 - accentMix) + accent[1] * accentMix;
        px[o + 2] = (surface[2] + (bg[2] - surface[2]) * shade[i] * 0.5) * (1 - accentMix) + accent[2] * accentMix;
        px[o + 3] = 255;
      }
      ctx.putImageData(frame, 0, 0);
    };

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DISSOLVE_MS);
      if (t < 0.45) {
        draw(t / 0.45, false);
      } else {
        if (!swapped) {
          swapped = true;
          applyTheme(dissolveTarget);
        }
        draw(1 - (t - 0.45) / 0.55, true);
      }
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDissolveTarget(null);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dissolveTarget, applyTheme]);

  const setThemeById = useCallback(
    (id: string) => {
      const found = findTheme(id);
      if (!found || found.id === theme.id) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion || dissolvingRef.current) {
        // A switch mid-dissolve lands instantly; the effect cleanup on
        // dissolveTarget clearing cancels the running sweep.
        setDissolveTarget(null);
        applyTheme(found);
        return;
      }
      setDissolveTarget(found);
    },
    [applyTheme, theme.id],
  );

  const value = useMemo(() => ({ theme, setThemeById }), [theme, setThemeById]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
      {dissolveTarget && (
        <canvas
          ref={canvasRef}
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[90] h-full w-full"
          style={{ imageRendering: "pixelated" }}
        />
      )}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
