"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useWindowContext } from "@/components/window-context";
import { useTheme } from "@/components/theme-context";
import { SITE_CONFIG } from "@/lib/site";
import LZString from "lz-string";
import { WindowShell } from "@/components/ui/window-shell";

const FRAME_DURATION_MS = 1000 / 30;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function BadAppleSkeleton() {
  return (
    <div className="w-full bg-[var(--th-surface)] border border-[var(--th-border)] shadow-[3px_3px_0px_var(--th-shadow)] rounded-[4px] overflow-hidden font-mono">
      <div className="bg-[var(--th-surface-alt)] border-b border-[var(--th-border-subtle)]/20 px-2.5 py-1.5 flex items-center gap-2 text-xs select-none">
        <span className="flex items-center gap-1.5 mr-1 shrink-0">
          <span className="size-3 rounded-full bg-[var(--th-red)]/60" />
          <span className="size-3 rounded-full bg-[var(--th-yellow)]/60" />
          <span className="size-3 rounded-full bg-[var(--th-green)]/60" />
        </span>
        <span className="text-[var(--th-text-dim)] text-[10px] tracking-wide">∷</span>
      </div>
      <div className="bg-[var(--th-bg)] p-6 flex items-center justify-center min-h-[258px]">
        <div className="size-2 rounded-full bg-[var(--th-cyan)]/40 animate-pulse" />
      </div>
    </div>
  );
}

export function BadAppleWindow({ className }: { className?: string }) {
  const windowCtx = useWindowContext();
  const { theme } = useTheme();
  const [frames, setFrames] = useState<string[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  // Autoplay policy blocks audible media without a gesture, so playback
  // starts muted (frames stay in sync via audio.currentTime) and the first
  // interaction anywhere unmutes it.
  const [muted, setMuted] = useState(true);

  const outRef = useRef<HTMLPreElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const playingRef = useRef(false);
  const mutedRef = useRef(true);
  const lastFrameRef = useRef(-1);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  const state = windowCtx.windows["badapple"];
  const isClosed = state?.isClosed ?? false;
  // Before registration, defaultMinimized true => treat as minimized
  const isMinimized = state ? state.isMinimized : true;

  // Fetch & decompress on mount (window starts expanded and autoplays) —
  // 2.2MB of frames, cached by browser/Vercel edge afterwards. If the user
  // minimizes mid-load the run cancels and retries on next expand.
  const framesRequestedRef = useRef(false);
  const framesLoadedRef = useRef(false);
  useEffect(() => {
    if (isMinimized || isClosed || framesRequestedRef.current) return;
    framesRequestedRef.current = true;
    let cancelled = false;
    fetch("/bad_apple/framesData.lz")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then((data) => {
        if (cancelled) return;
        const decompressed = LZString.decompressFromBase64(data);
        if (!decompressed) throw new Error("decompress failed");
        const parsed: unknown = JSON.parse(decompressed);
        if (!isStringArray(parsed) || parsed.length === 0) throw new Error("empty frames");
        // Normalize the literal "\\n" separators once at load instead of rebuilding every frame.
        framesLoadedRef.current = true;
        setFrames(parsed.map((frame) => frame.replace(/\\n/g, "\n")));
      })
      .catch((e) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
      // A minimize mid-load cancels this run; allow a retry on next expand.
      if (!framesLoadedRef.current) framesRequestedRef.current = false;
    };
  }, [isMinimized, isClosed]);

  // Responsive sizing for the square viewport. Font size fits the frame's
  // measured character grid into both dimensions, so every line renders and
  // nothing clips, at any component width.
  useEffect(() => {
    if (isMinimized || isClosed) return;
    const el = outRef.current;
    const container = viewportRef.current;
    if (!el || !container) return;
    const adjust = () => {
      if (!el || !container || !frames?.length) return;
      const frameLines = frames[0].split("\n");
      const rows = frameLines.length;
      const cols = Math.max(...frameLines.map((l) => l.length));
      // Width of one monospace glyph as a fraction of the font size,
      // measured in the element's actual font so the art keeps its true
      // aspect (cols × charRatio wide by rows tall).
      const measureCtx = document.createElement("canvas").getContext("2d");
      let charRatio = 0.6;
      if (measureCtx) {
        measureCtx.font = `10px ${getComputedStyle(el).fontFamily}`;
        charRatio = measureCtx.measureText("MMMMMMMMMM").width / 100;
      }
      const availW = container.clientWidth - 24;
      const availH = container.clientHeight - 24;
      // Fit inside both dimensions at the natural aspect. No stretching:
      // the frame block centers in the square at its real proportions.
      const size = Math.max(2, Math.min(availW / (cols * charRatio), availH / rows));
      el.style.fontSize = size + "px";
      el.style.lineHeight = "1";
      el.style.letterSpacing = "0";
    };
    adjust();
    const ro = new ResizeObserver(adjust);
    ro.observe(container);
    return () => ro.disconnect();
  }, [isMinimized, isClosed, frames]);

  // Scroll parallax for the clipped wallpaper: keep the glyph background
  // sized to the viewport and offset by the component's own position, so
  // the photo stays fixed behind the text while the window moves over it.
  // background-attachment: fixed alone is unreliable with background-clip:
  // text across browsers, hence the manual position.
  useEffect(() => {
    if (!theme.wallpaper || isMinimized || isClosed) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = outRef.current;
        const vp = viewportRef.current;
        if (!el || !vp) return;
        const rect = vp.getBoundingClientRect();
        el.style.backgroundSize = `${window.innerWidth}px ${window.innerHeight}px`;
        el.style.backgroundPosition = `${-rect.left}px ${-rect.top}px`;
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [theme.wallpaper, isMinimized, isClosed]);

  const renderAt = useCallback(
    (elapsed: number) => {
      if (!frames || !outRef.current) return;
      const idx = Math.min(Math.floor(elapsed / FRAME_DURATION_MS), frames.length - 1);
      // rAF fires at display rate (60/120Hz) but frames advance at 30fps.
      // Skipping repeat indices avoids a React re-render and text rebuild per tick.
      if (idx === lastFrameRef.current) return;
      lastFrameRef.current = idx;
      const pct = frames.length ? (idx / (frames.length - 1)) * 100 : 0;
      setProgress(pct);
      outRef.current.textContent = frames[idx];
    },
    [frames]
  );

  const start = useCallback(() => {
    if (!frames?.length) return;
    const audio = audioRef.current;
    setPlaying(true);
    startTimeRef.current = performance.now() - (audio?.currentTime || 0) * 1000;
    const tick = () => {
      const audioEl = audioRef.current;
      const elapsed = performance.now() - startTimeRef.current;
      const t = audioEl && !audioEl.paused && audioEl.currentTime ? audioEl.currentTime * 1000 : elapsed;
      renderAt(t);
      if (t < frames.length * FRAME_DURATION_MS - 16) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPlaying(false);
        setProgress(100);
      }
    };
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
    if (audio) {
      // Muted needs to be on the element itself when play() is called for
      // the autoplay to be allowed; state alone (React prop) isn't reliable.
      audio.muted = mutedRef.current;
      audio.play().catch(() => {});
    }
  }, [frames, renderAt]);

  const pause = useCallback(() => {
    setPlaying(false);
    cancelAnimationFrame(rafRef.current);
    if (audioRef.current) audioRef.current.pause();
  }, []);

  const toggle = useCallback(() => {
    if (playingRef.current) pause();
    else start();
  }, [start, pause]);

  // Auto-play as soon as frames are available while expanded — on first
  // load (window starts expanded now) and on every re-expand. No click needed.
  useEffect(() => {
    if (isClosed || isMinimized) {
      pause();
      return;
    }
    if (frames?.length && !playingRef.current) {
      const id = setTimeout(() => start(), 220);
      return () => clearTimeout(id);
    }
  }, [isMinimized, isClosed, frames, start, pause]);

  // Keep the audio element's muted flag in sync with state (React's muted
  // prop alone doesn't reliably apply), and unmute on the first interaction
  // anywhere so the soundtrack joins the already-playing animation in sync.
  useEffect(() => {
    mutedRef.current = muted;
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted, frames]);

  useEffect(() => {
    if (!muted) return;
    const unmute = () => {
      if (playingRef.current) setMuted(false);
    };
    window.addEventListener("pointerdown", unmute);
    window.addEventListener("keydown", unmute);
    return () => {
      window.removeEventListener("pointerdown", unmute);
      window.removeEventListener("keydown", unmute);
    };
  }, [muted]);

  // Audio event sync
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(rafRef.current);
    };
    const onEnded = () => {
      setPlaying(false);
      setProgress(100);
      cancelAnimationFrame(rafRef.current);
    };
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
    };
  }, [frames]);

  // Keyboard
  useEffect(() => {
    if (isMinimized || isClosed) return;
    const el = viewportRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "Escape") pause();
    };
    // Focus the viewport so space works without extra tab
    el.focus();
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [isMinimized, isClosed, toggle, pause]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (audio) {
        audio.pause();
        audio.src = "";
      }
    };
  }, []);

  return (
    <WindowShell
      id="badapple"
      title={`user@${SITE_CONFIG.username}: ~/.secret — zsh`}
      shortTitle="∷"
      nerdIcon="󰊠"
      headerClickableWhenMinimized
      headerTitle={
        <>
          <span className="text-[var(--th-text-dim)] hidden sm:inline text-[10px]">∷</span>
          <span className="text-[var(--th-text-dim)] hidden sm:inline">·</span>
          <span className="text-[var(--th-text-dim)] text-[10px] truncate hidden sm:inline">.secret</span>
          <span className="text-[var(--th-text-dim)]/50 text-[9px] truncate sm:hidden">∷</span>
        </>
      }
      headerRight={
        isMinimized ? (
          <span className="flex items-center gap-1.5 text-[9px] text-[var(--th-text-dim)]/60">
            <span className="hidden sm:inline">—</span>
            <span className="text-[var(--th-cyan)]/70 hidden sm:inline">click to reveal</span>
            <span className="sm:hidden text-[var(--th-cyan)]/70">○</span>
          </span>
        ) : (
          <span className="hidden sm:flex items-center gap-1.5 text-[9px] text-[var(--th-text-dim)]/70 shrink-0">
            <span className={`size-1.5 rounded-full ${playing ? "bg-[var(--th-green)] animate-pulse" : "bg-[var(--th-border-subtle)]"}`} />
            <span className="tabular-nums">{playing ? "●" : "○"}</span>
            {muted && playing && <span>muted · click for sound</span>}
          </span>
        )
      }
      minimizedHint={null}
      className={`bg-transparent ${className ?? ""}`}
      headerClassName="px-2.5 py-1.5"
      contentClassName="!p-0"
      expandedMaxHeight="max-h-[1000px]"
      onCloseExtra={pause}
      onMinimizeExtra={pause}
    >
      <div className="transition-colors duration-400">
        {!frames && !loadError ? (
          <div className="flex aspect-square w-full flex-col items-center justify-center p-6">
            <div className="flex flex-col items-center gap-3">
              <span className="size-1.5 rounded-full bg-[var(--th-cyan)]/50 animate-pulse" />
              <span className="text-[9px] tracking-[0.2em] text-[var(--th-text-dim)]/50">∷</span>
            </div>
          </div>
        ) : loadError ? (
          <div className="flex aspect-square w-full flex-col items-center justify-center p-6 text-center gap-2">
            <span className="text-[var(--th-red)] text-[10px] font-bold">∷ error</span>
            <span className="text-[var(--th-text-dim)] text-[9px] font-mono break-all">{loadError}</span>
          </div>
        ) : (
          <div
            ref={viewportRef}
            tabIndex={0}
            className="relative group/viewport flex aspect-square w-full justify-center items-center overflow-hidden transition-colors duration-400 outline-none"
          >
            <pre
              ref={outRef}
              className="m-0 p-2 sm:p-3 font-mono whitespace-pre text-center overflow-hidden flex justify-center items-center w-full select-none transition-colors duration-400"
              style={
                theme.wallpaper
                  ? {
                      fontSize: "4px",
                      lineHeight: "1",
                      width: "100%",
                      color: "transparent",
                      backgroundImage: `url(${theme.wallpaper})`,
                      // Sized and positioned from scroll handlers below so
                      // the clipped photo stays locked to the viewport
                      // while the window scrolls over it.
                      backgroundSize: "100vw 100vh",
                      backgroundPosition: "center",
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                    }
                  : {
                      fontSize: "4px",
                      lineHeight: "1",
                      width: "100%",
                      color: "var(--th-cyan)",
                    }
              }
            >
              {frames?.[0] ?? ""}
            </pre>

            {!playing && (
              <div className="absolute inset-0 flex items-center justify-center bg-[var(--th-bg)]/45 backdrop-blur-[0.5px] pointer-events-none transition-colors duration-400">
                <span className="size-9 sm:size-10 rounded-full bg-[var(--th-surface)] border border-[var(--th-border)] shadow-[2px_2px_0px_var(--th-shadow)] text-[var(--th-cyan)] flex items-center justify-center text-[10px] pl-0.5">
                  ▶
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={toggle}
              className="absolute inset-0 w-full h-full bg-transparent border-0 cursor-pointer"
              aria-label={playing ? "Pause" : "Play"}
            />
            <audio ref={audioRef} preload="none" playsInline muted className="hidden">
              <source src="/bad_apple/bad_apple.mp3" type="audio/mpeg" />
            </audio>

            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--th-border-subtle)]/20">
              <div className="h-full bg-[var(--th-cyan)] transition-[width] duration-100 ease-linear" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </div>
    </WindowShell>
  );
}
