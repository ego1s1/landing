"use client";

import { useCallback, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useWindowContext, WINDOW_IDS } from "@/components/window-context";
import type { WindowId } from "@/components/window-context";
import { useTheme } from "@/components/theme-context";
import { TrafficLights } from "@/components/ui/traffic-lights";
import { cn } from "@/lib/utils";

interface WindowShellProps {
  id: WindowId;
  title: string; // for dock / meta
  shortTitle?: string;
  nerdIcon?: string;
  headerTitle?: ReactNode; // rendered in title bar
  headerRight?: ReactNode;
  minimizedHint?: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
  expandedMaxHeight?: string; // default max-h-[2500px] or smaller per widget
  defaultMinimized?: boolean;
  onCloseExtra?: () => void;
  onMinimizeExtra?: () => void;
  onExpandExtra?: () => void;
  children: ReactNode;
  headerClickableWhenMinimized?: boolean; // click header to expand (easter egg)
}

export function WindowShell({
  id,
  title,
  shortTitle,
  nerdIcon = "󰆍",
  headerTitle,
  headerRight,
  minimizedHint,
  className,
  headerClassName,
  contentClassName,
  expandedMaxHeight = "max-h-[2500px]",
  defaultMinimized = false,
  onCloseExtra,
  onMinimizeExtra,
  onExpandExtra,
  children,
  headerClickableWhenMinimized = false,
}: WindowShellProps) {
  const { windows, registerWindow, restoreWindow } = useWindowContext();
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);

  // Staggered entrance per window, replayed on every theme switch. WAAPI
  // with fill backwards only, so the animation never fights the
  // collapsed/closed classes after it finishes.
  const playEntrance = useCallback((delay: number, rise: number, duration: number) => {
    const el = sectionRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { opacity: 0, transform: `translateY(${rise}px)` },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration, delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" },
    );
  }, []);

  const staggerIndex = Math.max(0, WINDOW_IDS.indexOf(id));

  // First load: windows cascade in page order.
  useEffect(() => {
    playEntrance(staggerIndex * 90, 16, 500);
  }, [playEntrance, staggerIndex]);

  // Theme switch: replay a quicker cascade under the dissolve sweep.
  const prevThemeId = useRef(theme.id);
  useEffect(() => {
    if (prevThemeId.current === theme.id) return;
    prevThemeId.current = theme.id;
    playEntrance(staggerIndex * 45, 8, 380);
  }, [theme.id, playEntrance, staggerIndex]);

  useEffect(() => {
    registerWindow(
      id,
      {
        title,
        shortTitle: shortTitle || title.replace(/^(cat|ls -la ~\/)\s*/, "").replace(/\.(md)$/, ""),
        icon: nerdIcon,
      },
      { isMinimized: defaultMinimized }
    );
  }, [id, title, shortTitle, nerdIcon, defaultMinimized, registerWindow]);

  const state = windows[id];
  // Before registration, fall back to defaultMinimized so first paint is correct (no flash)
  const isClosed = state?.isClosed ?? false;
  const isMinimized = state ? state.isMinimized : defaultMinimized;
  const isCollapsed = isClosed || isMinimized;

  const handleHeaderClick = () => {
    if (headerClickableWhenMinimized && isMinimized) {
      restoreWindow(id);
      onExpandExtra?.();
    }
  };

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-label={title}
      className={cn(
        "grid w-full bg-[var(--th-surface)] border border-[var(--th-border)] rounded-[4px] overflow-hidden font-mono origin-left transition-[transform,opacity,grid-template-rows,border-color] duration-300 ease-out motion-reduce:transition-none",
        // softer, diffused shadow to complement wallpaper blur — not the old hard pixel 3px
        "shadow-[0_10px_30px_rgba(0,0,0,0.32),0_2px_8px_rgba(0,0,0,0.22),0_0_0_1px_color-mix(in_srgb,var(--th-border)_12%,transparent)]",
        isClosed
          ? "opacity-0 -translate-x-16 scale-95 max-h-0 border-transparent shadow-none pointer-events-none [grid-template-rows:0fr_0fr]"
          : `opacity-100 translate-x-0 scale-100 [grid-template-rows:auto_1fr] ${expandedMaxHeight}`,
        className
      )}
    >
      <div
        className={cn(
          "min-h-0 overflow-hidden bg-[var(--th-surface-alt)] border-b border-[var(--th-border-subtle)]/20 px-3.5 py-2 flex items-center justify-between gap-2 text-xs select-none",
          headerClickableWhenMinimized && isMinimized && "cursor-pointer hover:bg-[var(--th-surface-alt)]/80",
          headerClassName
        )}
        onClick={headerClickableWhenMinimized && isMinimized ? handleHeaderClick : undefined}
        role={headerClickableWhenMinimized && isMinimized ? "button" : undefined}
        tabIndex={headerClickableWhenMinimized && isMinimized ? 0 : undefined}
        onKeyDown={
          headerClickableWhenMinimized && isMinimized
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleHeaderClick();
                }
              }
            : undefined
        }
      >
        <div className="flex items-center gap-2 min-w-0">
          <TrafficLights id={id} onCloseExtra={onCloseExtra} onMinimizeExtra={onMinimizeExtra} onExpandExtra={onExpandExtra} />
          {headerTitle ?? <span className="font-semibold text-[var(--th-accent)] tracking-wide truncate">{title}</span>}
          {isMinimized && minimizedHint}
        </div>
        <div className="flex items-center gap-2 text-[9px] text-[var(--th-text-dim)] shrink-0">
          {headerRight ??
            (isMinimized ? (
              <button type="button" onClick={() => restoreWindow(id)} className="text-[var(--th-cyan)] hover:underline cursor-pointer font-bold">
                [EXPAND]
              </button>
            ) : (
              <>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-none bg-[var(--th-bg)] border border-[var(--th-border-subtle)]">UTF-8</span>
                <span className="px-1.5 py-0.5 rounded-none bg-[var(--th-bg)] border border-[var(--th-border-subtle)] text-[var(--th-cyan)]">RO</span>
              </>
            ))}
        </div>
      </div>

      <div
        inert={isCollapsed || undefined}
        aria-hidden={isCollapsed || undefined}
        className={cn(
          "grid min-h-0 overflow-hidden transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
          isCollapsed ? "[grid-template-rows:0fr]" : "[grid-template-rows:1fr]"
        )}
      >
        <div className={cn("min-h-0 overflow-hidden text-[var(--th-text)]", contentClassName)}>{children}</div>
      </div>
    </section>
  );
}
