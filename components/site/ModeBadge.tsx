"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { modeOf, useServiceStatus } from "@/lib/client/status";
import { SelfHostSteps } from "@/components/app/SelfHost";

const ROWS = [
  { key: "ai", name: "Claude", what: "Understands any phrasing, in any Indian language. Reads any meeting.", off: "Built-in parser: Hindi, Hinglish, English" },
  { key: "tts", name: "Sarvam", what: "Natural Indian voices in 11 languages; speech-to-text in 22.", off: "The browser's own voice" },
  { key: "whatsapp", name: "WhatsApp", what: "Real messages and voice notes to clients.", off: "Plays on the on-screen phone" },
  { key: "wispr", name: "Wispr", what: "Live meetings from Wispr Notetaker; Flow dictation anywhere.", off: "Sample meetings, paste a transcript" },
] as const;

/**
 * The glass pill that says which Munshi you are using.
 * Offline: everything runs on this machine with no keys. AI: one or more keys are live.
 */
export function ModeBadge({ compact = false }: { compact?: boolean }) {
  const s = useServiceStatus();
  const mode = modeOf(s);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  const on = (k: (typeof ROWS)[number]["key"]) => (k === "wispr" ? !!s : !!s?.[k]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="group flex h-9 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] pl-2.5 pr-3 text-[12px] text-fg-2 transition hover:border-white/20 hover:bg-white/[0.07]"
        aria-expanded={open}
      >
        <span className="relative grid size-4 place-items-center">
          <span className={`absolute inset-0 rounded-full ${mode === "ai" ? "bg-brass/30 animate-ping [animation-duration:2.4s]" : ""}`} />
          <span className={`size-2 rounded-full ${mode === "ai" ? "bg-brass shadow-[0_0_10px_#d6ad62]" : mode === "offline" ? "bg-jade/90" : "bg-fg-3"}`} />
        </span>
        <span className={`whitespace-nowrap font-medium text-fg ${compact ? "hidden sm:inline" : ""}`}>{mode === "ai" ? "AI mode" : mode === "offline" ? "Offline mode" : "Checking"}</span>
        {!compact && (
          <span className="hidden items-center gap-1 sm:flex">
            {ROWS.map((r) => (
              <span key={r.key} className={`size-1.5 rounded-full ${on(r.key) && r.key !== "wispr" ? "bg-brass" : "bg-white/15"}`} />
            ))}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="tray absolute right-0 top-11 z-50 max-h-[calc(100dvh-90px)] w-[min(380px,calc(100vw-24px))] overflow-y-auto rounded-2xl p-4 text-left"
            style={{ background: "linear-gradient(180deg,#1b1a1e,#141317)" }}
          >
            <p className="eyebrow mb-1">{mode === "ai" ? "AI mode" : "Offline mode"}</p>
            <p className="mb-3 text-[13px] leading-relaxed text-fg-2">
              {mode === "ai"
                ? "Keys are live. Law, deadlines and documents still come from code; the keys add understanding and voice."
                : "Running with no API keys. Deadlines, documents and the full demo work. Keys upgrade the parts below."}
            </p>
            <ul className="space-y-2.5">
              {ROWS.map((r) => {
                const live = r.key === "wispr" ? false : on(r.key);
                return (
                  <li key={r.key} className="flex gap-3">
                    <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${live ? "bg-brass shadow-[0_0_8px_#d6ad62]" : "bg-white/20"}`} />
                    <div className="min-w-0 text-[12.5px] leading-snug">
                      <span className="text-fg">{r.name}</span>
                      <span className="text-fg-3"> · {live ? "live" : r.key === "wispr" ? (s?.db ? "connect in Meetings" : "on your own copy") : "not set"}</span>
                      <p className="text-fg-3">{live ? r.what : r.off}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            {mode !== "ai" && (
              <div className="mt-4 border-t border-white/[0.08] pt-4">
                <p className="eyebrow mb-1 text-brass">Turn on AI mode</p>
                <p className="mb-3 text-[12.5px] leading-relaxed text-fg-3">
                  Run your own copy with Docker and put your keys in <span className="font-mono text-fg-2">.env</span> — keys never go in the browser.
                </p>
                <SelfHostSteps dense />
              </div>
            )}
            <Link href="/how-it-works#modes" className="mt-3 inline-block text-[12px] text-brass hover:text-brass-2">
              How the two modes work →
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
