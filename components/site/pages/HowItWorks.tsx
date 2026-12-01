"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Motif } from "../Motif";
import { ArrowUpRight } from "lucide-react";
import { Diagram, type DEdge, type DNode } from "../Diagram";
import { Modes } from "../sections/Modes";
import { Clock138, OneSentence, SearchLanes, ThreeSteps } from "../explain/how";

const ease = [0.16, 1, 0.3, 1] as const;

const PIPE_NODES: DNode[] = [
  { id: "flow", x: 20, y: 30, title: "Wispr Flow", sub: "hold fn · any app", tone: "brass" },
  { id: "note", x: 20, y: 120, title: "Wispr Notetaker", sub: "MCP · OAuth · read-only", tone: "brass" },
  { id: "mic", x: 20, y: 210, title: "Munshi's mic", sub: "Sarvam Saaras · browser", tone: "plain" },
  { id: "wa", x: 20, y: 300, title: "WhatsApp voice note", sub: "webhook → speech-to-text", tone: "plain" },
  { id: "parse", x: 290, y: 75, w: 200, title: "Understanding", sub: "offline parser | Claude", tone: "plain" },
  { id: "extract", x: 290, y: 255, w: 200, title: "Meeting reader", sub: "rules | Claude · quotes kept", tone: "plain" },
  { id: "intent", x: 560, y: 75, w: 170, title: "One intent", sub: "typed · read back", tone: "plain" },
  { id: "card", x: 560, y: 255, w: 170, title: "Case card", sub: "every fact has a source", tone: "plain" },
  { id: "law", x: 800, y: 165, w: 200, title: "Law engine", sub: "deadlines · citation guard", tone: "sindoor" },
  { id: "tpl", x: 1070, y: 40, w: 200, title: "Court documents", sub: "6 kinds · Hindi | English", tone: "jade" },
  { id: "diary", x: 1070, y: 165, w: 200, title: "Diary", sub: "peshi · client updates", tone: "jade" },
  { id: "client", x: 1070, y: 290, w: 200, title: "Client", sub: "WhatsApp · 22 languages", tone: "jade" },
];
const PIPE_EDGES: DEdge[] = [
  { from: "flow", to: "parse" },
  { from: "mic", to: "parse" },
  { from: "wa", to: "parse", dashed: true },
  { from: "note", to: "extract" },
  { from: "parse", to: "intent" },
  { from: "extract", to: "card" },
  { from: "intent", to: "law" },
  { from: "card", to: "law" },
  { from: "law", to: "tpl" },
  { from: "law", to: "diary" },
  { from: "diary", to: "client" },
];

const DEPS = [
  ["Wispr Flow · Notetaker", "Voice in, meetings in", "Any dictation tool types into the same bar; paste or upload a transcript"],
  ["Claude", "~₹10 per drafted case, cached", "Built-in parser and meeting reader — the law is code anyway"],
  ["Sarvam", "Per-character voice pricing", "The browser's own voice and speech recognition"],
  ["WhatsApp Cloud API", "Per-conversation pricing", "On-screen phone preview, or an SMS link"],
  ["Postgres + local search", "Runs on our server, no per-query cost", "A browser-only chamber"],
];

export function HowItWorks() {
  return (
    <div className="pb-10">
      <section className="relative overflow-hidden pb-16 pt-40 sm:pt-48">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_500px_at_30%_0%,rgb(214_173_98/0.1),transparent_70%)]" />
        <Motif>§138</Motif>
        <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
          <p className="ledger mb-8 max-w-[420px]">
            <b>Under the hood</b> <span>How Munshi works</span>
          </p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease }} className="display-xl max-w-[1000px] text-balance text-fg">
            Voice in. <span className="serif-i text-brass">Law in code.</span> Paper out.
          </motion.h1>
          <p className="lede mt-8 max-w-[600px]">Speak once. Munshi understands it, checks the law in code, and writes the paper.</p>
        </div>
      </section>

      <ThreeSteps />
      <OneSentence />
      <Clock138 />
      <SearchLanes />

      <section className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-6 max-w-[420px]">
          <b>For engineers</b> <span>The full pipeline</span>
        </p>
        <div className="slab rounded-3xl p-4 sm:p-8">
          <Diagram nodes={PIPE_NODES} edges={PIPE_EDGES} width={1290} height={380} label="Voice inputs flow through understanding and the law engine into documents, the diary and client updates" />
        </div>
      </section>

      <Modes standalone />

      <section className="mx-auto mt-10 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-6 max-w-[480px]">
          <b>Dependencies</b> <span>If one gets costly or stops</span>
        </p>
        <div className="overflow-hidden rounded-2xl border border-white/[0.07]">
          <div className="hidden grid-cols-[1fr_1fr_1.4fr] gap-4 bg-white/[0.03] px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3 sm:grid">
            <span>Dependency</span>
            <span>Cost</span>
            <span>If it stops working</span>
          </div>
          {DEPS.map(([a, b, c]) => (
            <div key={a} className="grid gap-1 border-t border-white/[0.06] px-5 py-4 text-[13.5px] sm:grid-cols-[1fr_1fr_1.4fr] sm:gap-4">
              <span className="text-fg">{a}</span>
              <span className="text-fg-2">{b}</span>
              <span className="text-fg-2">{c}</span>
            </div>
          ))}
        </div>
        <Link href="/app" className="btn-brass mt-12 inline-flex h-12 items-center gap-2 rounded-full pl-6 pr-5 text-[15px] font-medium">
          Try it in the demo chamber <ArrowUpRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
