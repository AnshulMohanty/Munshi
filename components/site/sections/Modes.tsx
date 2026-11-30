"use client";
import Link from "next/link";
import { ArrowUpRight, Check, Minus } from "lucide-react";
import { modeOf, useServiceStatus } from "@/lib/client/status";

const ROWS: { what: string; offline: string; ai: string }[] = [
  { what: "Deadlines, sections, court documents", offline: "Computed in code", ai: "Same code — the AI never decides law" },
  { what: "Understanding what you say", offline: "Built-in parser · Hindi, Hinglish, English", ai: "Claude · any phrasing, any Indian language" },
  { what: "Reading a meeting", offline: "Rule-based extractor with source lines", ai: "Claude reads any transcript" },
  { what: "Munshi's voice", offline: "Your browser's voice", ai: "Sarvam Bulbul · 11 languages" },
  { what: "Your own mic (backup to Flow)", offline: "Chrome speech recognition", ai: "Sarvam Saaras · 22 languages" },
  { what: "Client updates", offline: "13 languages · on-screen phone", ai: "22 languages · real WhatsApp voice notes" },
  { what: "Search across files", offline: "Local embeddings + keywords", ai: "Plus written answers with citations" },
];

export function Modes({ standalone = false }: { standalone?: boolean }) {
  const s = useServiceStatus();
  const mode = modeOf(s);
  return (
    <section id="modes" className={`relative ${standalone ? "py-20" : "py-24 sm:py-32"}`} aria-label="Two modes">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        {!standalone && (
          <p className="ledger mb-8 max-w-[480px]">
            <b>§ 06</b> <span>Two modes, one Munshi</span>
          </p>
        )}
        <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
          <h2 className="display-lg text-balance text-fg">
            Works with <span className="serif-i text-brass">no keys at all.</span> Gets better with them.
          </h2>
          <p className="lede max-w-[460px]">
            Every court-facing decision is deterministic code, so Munshi runs fully offline. API keys only upgrade how it listens, speaks and
            delivers. The glass pill at the top of every page tells you which Munshi you&apos;re using.
          </p>
        </div>

        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          {(["offline", "ai"] as const).map((m) => {
            const live = mode === m;
            return (
              <div
                key={m}
                className={`relative overflow-hidden rounded-3xl border p-7 transition ${
                  live ? "border-brass/50 bg-gradient-to-b from-brass/[0.08] to-transparent" : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={`size-2.5 rounded-full ${m === "ai" ? "bg-brass shadow-[0_0_12px_#d6ad62]" : "bg-jade"}`} />
                    <h3 className="font-display text-[30px] text-fg">{m === "ai" ? "AI mode" : "Offline mode"}</h3>
                  </div>
                  {live && <span className="rounded-full border border-brass/40 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-brass">This server</span>}
                </div>
                <p className="mt-2 text-[14px] text-fg-3">
                  {m === "ai" ? "ANTHROPIC_API_KEY · SARVAM_API_KEY · WhatsApp · Wispr sign-in" : "No .env, no keys — what a judge sees on docker compose up"}
                </p>
                <ul className="mt-6 divide-y divide-white/[0.06]">
                  {ROWS.map((r) => (
                    <li key={r.what} className="grid grid-cols-[1fr_1.1fr] gap-4 py-3 text-[13.5px]">
                      <span className="text-fg-3">{r.what}</span>
                      <span className="flex items-start gap-2 text-fg">
                        {m === "offline" && r.offline.startsWith("Computed") ? <Check className="mt-0.5 size-4 shrink-0 text-jade" /> : m === "ai" ? <Check className="mt-0.5 size-4 shrink-0 text-brass" /> : <Minus className="mt-0.5 size-4 shrink-0 text-fg-3" />}
                        {m === "ai" ? r.ai : r.offline}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        {!standalone && (
          <Link href="/how-it-works#modes" className="mt-8 inline-flex items-center gap-1.5 text-[14px] text-brass hover:text-brass-2">
            What each key adds, and what happens if it stops working <ArrowUpRight className="size-4" />
          </Link>
        )}
      </div>
    </section>
  );
}
