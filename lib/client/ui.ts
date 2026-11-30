"use client";
import { create } from "zustand";

/** Overlays that live above every chamber page. */
export const useUi = create<{
  ask: boolean;
  transcript: boolean;
  setAsk: (v: boolean) => void;
  setTranscript: (v: boolean) => void;
}>((set) => ({
  ask: false,
  transcript: false,
  setAsk: (ask) => set({ ask }),
  setTranscript: (transcript) => set({ transcript }),
}));
