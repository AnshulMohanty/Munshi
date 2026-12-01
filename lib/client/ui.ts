"use client";
import { create } from "zustand";

export type DockTab = "talk" | "search";

/**
 * What floats above every chamber page.
 * The Ask Munshi dock is a small button until it is opened; it then shows "Talk" (voice commands)
 * or "Search" (every file, by meaning), and minimises back to the button.
 */
export const useUi = create<{
  dock: DockTab | null;
  lastTab: DockTab;
  transcript: boolean;
  openDock: (tab?: DockTab) => void;
  closeDock: () => void;
  toggleDock: () => void;
  /** kept for older callers: true opens the dock on Search */
  setAsk: (v: boolean) => void;
  setTranscript: (v: boolean) => void;
}>((set, get) => ({
  dock: null,
  lastTab: "talk",
  transcript: false,
  openDock: (tab) => {
    const t = tab ?? get().lastTab;
    set({ dock: t, lastTab: t });
  },
  closeDock: () => set({ dock: null }),
  toggleDock: () => (get().dock ? set({ dock: null }) : set({ dock: get().lastTab })),
  setAsk: (v) => (v ? get().openDock("search") : get().closeDock()),
  setTranscript: (transcript) => set({ transcript }),
}));
