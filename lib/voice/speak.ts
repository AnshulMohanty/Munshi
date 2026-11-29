"use client";
/**
 * Munshi's voice. Uses the server text-to-speech (Sarvam) when a key is configured,
 * otherwise the browser's own speech engine. Never throws: voice is a bonus, not a dependency.
 */
import type { LangCode } from "../types";

let audio: HTMLAudioElement | null = null;
let token = 0;

function voices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return Promise.resolve([]);
  const list = window.speechSynthesis.getVoices();
  if (list.length) return Promise.resolve(list);
  return new Promise((resolve) => {
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1200);
  });
}

export function hasBrowserVoice(lang: LangCode): Promise<boolean> {
  return voices().then((v) => v.some((x) => x.lang.replace("_", "-").toLowerCase().startsWith(lang.slice(0, 2).toLowerCase())));
}

export function stopSpeaking() {
  token++;
  try {
    window.speechSynthesis?.cancel();
  } catch {}
  if (audio) {
    audio.pause();
    audio = null;
  }
}

export interface SpeakOpts {
  lang: LangCode;
  server: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  /** progress 0..1 while playing */
  onProgress?: (p: number) => void;
}

export async function speak(text: string, o: SpeakOpts): Promise<void> {
  stopSpeaking();
  const my = ++token;
  if (o.server) {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang: o.lang }),
      });
      if (res.ok && my === token) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        audio = new Audio(url);
        const a = audio;
        await new Promise<void>((resolve) => {
          a.onplay = () => o.onStart?.();
          a.ontimeupdate = () => a.duration && o.onProgress?.(a.currentTime / a.duration);
          a.onended = a.onerror = () => resolve();
          a.play().catch(() => resolve());
        });
        URL.revokeObjectURL(url);
        o.onEnd?.();
        return;
      }
    } catch {
      /* fall through to the browser voice */
    }
  }
  if (my !== token) return;
  await browserSpeak(text, o, my);
}

async function browserSpeak(text: string, o: SpeakOpts, my: number) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    o.onEnd?.();
    return;
  }
  const list = await voices();
  const want = o.lang.toLowerCase();
  const voice =
    list.find((v) => v.lang.replace("_", "-").toLowerCase() === want) ??
    list.find((v) => v.lang.toLowerCase().startsWith(want.slice(0, 2)));
  if (!voice && o.lang !== "en-IN") {
    // no voice for this script on this device: show text only
    o.onEnd?.();
    return;
  }
  if (my !== token) return;
  await new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? o.lang;
    u.rate = 1.0;
    const words = Math.max(1, text.split(/\s+/).length);
    let spoken = 0;
    u.onstart = () => o.onStart?.();
    u.onboundary = () => {
      spoken++;
      o.onProgress?.(Math.min(1, spoken / words));
    };
    u.onend = u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
  o.onEnd?.();
}
