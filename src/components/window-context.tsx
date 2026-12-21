"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { WINDOW_ID_REGEX, WINDOW_MAX_CLOSED } from "@/lib/constants";

// Closed set of window ids, one per live WindowShell/Card call site.
export const WINDOW_IDS = [
  "hero",
  "about",
  "experience",
  "stack",
  "projects",
  "steam",
  "about-site",
  "badapple",
] as const;

export type WindowId = (typeof WINDOW_IDS)[number];

export interface WindowState {
  isMinimized: boolean;
  isClosed: boolean;
}

interface WindowMeta {
  title: string;
  shortTitle: string;
  icon?: string;
}

type WindowRegistry = {
  windows: Partial<Record<WindowId, WindowState>>;
  metaMap: Partial<Record<WindowId, WindowMeta>>;
};

interface WindowContextType {
  windows: Partial<Record<WindowId, WindowState>>;
  metaMap: Partial<Record<WindowId, WindowMeta>>;
  registerWindow: (id: WindowId, meta: WindowMeta, initial?: Partial<WindowState>) => void;
  closeWindow: (id: WindowId) => void;
  minimizeWindow: (id: WindowId) => void;
  restoreWindow: (id: WindowId) => void;
  restoreAll: () => void;
}

const WindowContext = createContext<WindowContextType | null>(null);

export function WindowProvider({ children }: { children: ReactNode }) {
  // One registry state so meta and window state register atomically.
  const [registry, setRegistry] = useState<WindowRegistry>({ windows: {}, metaMap: {} });

  const registerWindow = useCallback(
    (id: WindowId, meta: WindowMeta, initial?: Partial<WindowState>) => {
      if (!WINDOW_ID_REGEX.test(id)) return;
      setRegistry((prev) => {
        if (prev.windows[id]) return prev;
        if (Object.keys(prev.windows).length >= WINDOW_MAX_CLOSED) return prev;
        return {
          windows: {
            ...prev.windows,
            [id]: {
              isMinimized: initial?.isMinimized ?? false,
              isClosed: initial?.isClosed ?? false,
            },
          },
          metaMap: { ...prev.metaMap, [id]: meta },
        };
      });
    },
    []
  );

  const patchWindow = useCallback(
    (id: WindowId, patch: (state: WindowState) => WindowState) => {
      setRegistry((prev) => ({
        ...prev,
        windows: {
          ...prev.windows,
          [id]: patch(prev.windows[id] ?? { isMinimized: false, isClosed: false }),
        },
      }));
    },
    []
  );

  const closeWindow = useCallback(
    (id: WindowId) => patchWindow(id, (state) => ({ ...state, isClosed: true })),
    [patchWindow]
  );

  const minimizeWindow = useCallback(
    (id: WindowId) =>
      patchWindow(id, (state) => ({ ...state, isMinimized: !state.isMinimized })),
    [patchWindow]
  );

  const restoreWindow = useCallback(
    (id: WindowId) => patchWindow(id, () => ({ isMinimized: false, isClosed: false })),
    [patchWindow]
  );

  const restoreAll = useCallback(() => {
    setRegistry((prev) => {
      const windows: Partial<Record<WindowId, WindowState>> = {};
      for (const id of WINDOW_IDS) {
        if (prev.windows[id]) windows[id] = { isMinimized: false, isClosed: false };
      }
      return { ...prev, windows };
    });
  }, []);

  const value = useMemo<WindowContextType>(
    () => ({
      windows: registry.windows,
      metaMap: registry.metaMap,
      registerWindow,
      closeWindow,
      minimizeWindow,
      restoreWindow,
      restoreAll,
    }),
    [registry, registerWindow, closeWindow, minimizeWindow, restoreWindow, restoreAll]
  );

  return <WindowContext.Provider value={value}>{children}</WindowContext.Provider>;
}

export function useWindowContext() {
  const ctx = useContext(WindowContext);
  if (!ctx) {
    throw new Error("useWindowContext must be used within WindowProvider");
  }
  return ctx;
}
