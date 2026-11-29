"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Motif } from "../Motif";
import { ArrowUpRight } from "lucide-react";
import { Diagram, type DEdge, type DNode } from "../Diagram";
import { Modes } from "../sections/Modes";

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

const RAG_NODES: DNode[] = [
  { id: "q", x: 20, y: 120, w: 170, title: "Your question", sub: "Hindi · Hinglish · English", tone: "brass" },
  { id: "emb", x: 260, y: 20, w: 210, title: "Meaning", sub: "multilingual-e5 · on server", tone: "plain" },
  { id: "fts", x: 260, y: 120, w: 210, title: "Words", sub: "Postgres full-text", tone: "plain" },
  { id: "trg", x: 260, y: 220, w: 210, title: "Spelling", sub: "trigram on romanised keys", tone: "plain" },
  { id: "rrf", x: 550, y: 120, w: 190, title: "Rank fusion", sub: "reciprocal rank", tone: "plain" },
  { id: "pass", x: 810, y: 120, w: 200, title: "Passages", sub: "meetings · drafts · law", tone: "jade" },
  { id: "ans", x: 1080, y: 120, w: 190, title: "Answer", sub: "with [n] citations · key", tone: "brass" },
];
const RAG_EDGES: DEdge[] = [
  { from: "q", to: "emb" },
  { from: "q", to: "fts" },
  { from: "q", to: "trg" },
  { from: "emb", to: "rrf" },
  { from: "fts", to: "rrf" },
  { from: "trg", to: "rrf" },
  { from: "rrf", to: "pass" },
  { from: "pass", to: "ans", dashed: true },
];

const RULES = [
  ["Cheque presented within validity", "3 months from the cheque date", "S.138 proviso (a)"],
  ["Demand notice in time", "within 30 days of the bank's information", "S.138 proviso (b)"],
  ["Time to pay", "15 days from service of notice", "S.138 proviso (c)"],
  ["Cause of action", "the day after the 15 days end", "S.138 · S.142"],
  ["Last date to file", "one month from cause of action, first day excluded", "S.142(1)(b) · Econ Antri (2014)"],
  ["Premature complaint", "filed before the cause of action — not maintainable", "Yogendra Pratap Singh (2014)"],
  ["Holidays", "a last day on a Sunday or court holiday moves to the next working day", "S.10 General Clauses Act"],
  ["Jurisdiction", "where the payee's bank branch is", "S.142(2)(a)"],
];

const DEPS = [
  ["Wispr Flow / Notetaker", "Voice in, meetings in", "Any dictation tool types into the same bar; transcripts can be pasted or uploaded"],
  ["Claude (Anthropic)", "est. ₹10 per drafted case; prompts cached", "Offline parser and rule-based meeting reader; every legal output is code anyway"],
  ["Sarvam", "Per-character speech pricing", "Browser voice and Chrome speech recognition; text-only client updates"],
  ["WhatsApp Cloud API", "Per-conversation pricing in India", "On-screen phone preview, or an SMS link to the same update"],
  ["Postgres + local search model", "Runs on the same server; no per-query cost", "Browser-only chamber if the database is down"],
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
          <p className="lede mt-8 max-w-[640px]">
            Every voice — Flow dictation, a Notetaker meeting, Munshi&apos;s own mic, a WhatsApp voice note — becomes one typed intent. Deterministic code
            does the law; language models only help with language, and only when you give them a key.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="slab rounded-3xl p-4 sm:p-8">
          <p className="eyebrow mb-4">The pipeline</p>
          <Diagram nodes={PIPE_NODES} edges={PIPE_EDGES} width={1290} height={380} label="Voice inputs flow through understanding and the law engine into documents, the diary and client updates" />
        </div>
      </section>

      <section id="trust" className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="ledger mb-6 max-w-[360px]">
              <b>Trust</b> <span>Law in code</span>
            </p>
            <h2 className="display-md text-balance text-fg">A model never decides a deadline.</h2>
            <p className="lede mt-5">
              The Section 138 clock is pure TypeScript, unit-tested rule by rule. Citations are checked against a whitelist; anything
              off-list is flagged and blocked. Old law is mapped to new — CrPC 200 becomes BNSS 223 on the page, with a chip that says so.
            </p>
            <ul className="mt-6 space-y-2.5 text-[14px] text-fg-2">
              <li>• Amounts, dates and cheque numbers are read back before they are saved.</li>
              <li>• A missing fact becomes a question. Noise gets “dobara boliye”, not an action.</li>
              <li>• Every value on the court paper links to the line the client said it in.</li>
              <li>• Every document is a draft for the advocate&apos;s approval.</li>
            </ul>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/[0.07]">
            {RULES.map(([a, b, c], i) => (
              <motion.div
                key={a}
                initial={{ opacity: 0, x: 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease, delay: i * 0.05 }}
                className="grid gap-1 border-b border-white/[0.06] bg-white/[0.015] px-5 py-4 last:border-0 sm:grid-cols-[1fr_1.2fr_auto] sm:items-center sm:gap-4"
              >
                <span className="text-[14px] text-fg">{a}</span>
                <span className="text-[13px] text-fg-2">{b}</span>
                <span className="font-mono text-[11px] text-brass">{c}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="search" className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-6 max-w-[420px]">
          <b>Retrieval</b> <span>Ask Munshi</span>
        </p>
        <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
          <h2 className="display-md text-balance text-fg">Find the one case in five hundred — by meaning, by words, by spelling.</h2>
          <p className="lede">
            “Wo PNB Hazratganj wala cheque” finds Gupta vs Verma even though the file says पंजाब नेशनल बैंक. Embeddings run on the server, so client
            files never leave it. With a key, Claude writes an answer that cites only the passages it was given.
          </p>
        </div>
        <div className="slab mt-10 rounded-3xl p-4 sm:p-8">
          <Diagram nodes={RAG_NODES} edges={RAG_EDGES} width={1290} height={310} label="A question is searched three ways, fused, and answered from the passages" />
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
