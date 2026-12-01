"use client";
import { motion, type Variants } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  CheckCheck,
  CircleHelp,
  FileText,
  Gavel,
  Mic,
  PenLine,
  Play,
  Quote,
  Scale,
  Search,
  Sparkles,
  Type,
  Waypoints,
} from "lucide-react";
import { cx } from "@/components/ui/bits";

const ease = [0.16, 1, 0.3, 1] as const;
const inView = { once: true, margin: "-80px" } as const;

/* ------------------------------------------------------------------ three steps */

/** Deterministic bar heights for the waveform: no randomness during render. */
const WAVE = Array.from({ length: 30 }, (_, i) => 6 + ((i * 37 + 11) % 23));

function SpeakVisual() {
  return (
    <div className="flex h-full flex-col justify-center gap-4 rounded-2xl border border-white/[0.06] bg-black/30 p-4">
      <div className="flex items-center gap-3">
        <motion.kbd
          animate={{ y: [0, 2, 2, 0], backgroundColor: ["rgba(255,255,255,0.06)", "rgba(214,173,98,0.28)", "rgba(214,173,98,0.28)", "rgba(255,255,255,0.06)"] }}
          transition={{ duration: 3, repeat: Infinity, times: [0, 0.08, 0.85, 0.95] }}
          className="grid h-9 w-11 shrink-0 place-items-center rounded-lg border border-white/15 font-mono text-[12px] text-fg"
        >
          fn
        </motion.kbd>
        <div className="flex h-9 min-w-0 flex-1 items-center gap-[3px] overflow-hidden" aria-hidden>
          {WAVE.map((h, i) => (
            <motion.span
              key={i}
              className="w-[3px] shrink-0 rounded-full bg-brass"
              animate={{ height: [4, h, 4] }}
              transition={{ duration: 0.8 + (i % 5) * 0.14, repeat: Infinity, delay: i * 0.035, ease: "easeInOut" }}
            />
          ))}
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={inView}
        transition={{ duration: 0.7, ease, delay: 0.5 }}
        className="rounded-2xl rounded-bl-md bg-brass/[0.12] px-3.5 py-2.5 text-[13.5px] leading-snug text-fg ring-1 ring-brass/25"
      >
        “Iska 138 ka complaint bana do…”
      </motion.div>
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">Wispr Flow · Hinglish → text</p>
    </div>
  );
}

function LawVisual() {
  const dots = [
    { at: 4, label: "Served", d: "18 Oct" },
    { at: 38, label: "Cause", d: "3 Nov" },
    { at: 72, label: "Last date", d: "3 Dec", hot: true },
  ];
  return (
    <div className="relative h-full overflow-hidden rounded-2xl border border-white/[0.06] bg-black/30 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">Computed in code</p>
      <div className="relative mx-1 mt-12 h-px bg-white/15">
        {dots.map((d) => (
          <div key={d.label} className="absolute top-0" style={{ left: `${d.at}%` }}>
            <span className={cx("absolute -translate-x-1/2 -translate-y-1/2 rounded-full", d.hot ? "size-3 bg-sindoor shadow-[0_0_14px_#ff5b3a]" : "size-2 bg-fg-2")} />
            <span className="absolute left-0 top-3 -translate-x-1/2 whitespace-nowrap text-center">
              <span className={cx("block font-mono text-[10px]", d.hot ? "text-sindoor" : "text-fg-3")}>{d.d}</span>
              <span className="block text-[11px] text-fg-2">{d.label}</span>
            </span>
          </div>
        ))}
        <motion.div
          className="absolute -top-7 bottom-[-6px] w-px bg-sindoor"
          initial={{ left: "20%" }}
          whileInView={{ left: "92%" }}
          viewport={inView}
          transition={{ duration: 1.6, ease, delay: 0.3 }}
        >
          <span className="absolute -top-1 left-0 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full bg-sindoor px-1.5 py-0.5 font-mono text-[9.5px] text-white">
            7 Dec
          </span>
        </motion.div>
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 2.2, rotate: -14 }}
        whileInView={{ opacity: 1, scale: 1, rotate: -6 }}
        viewport={inView}
        transition={{ type: "spring", stiffness: 420, damping: 16, delay: 1.7 }}
        className="stamp !px-3 !py-1.5"
        style={{ position: "absolute", right: 16, bottom: 14 }}
      >
        <span className="text-[18px] font-bold leading-none tracking-wider">Late</span>
        <span className="mt-0.5 text-[9px] tracking-[0.2em]">4 days</span>
      </motion.div>
    </div>
  );
}

function PaperVisual() {
  const lines = [92, 78, 86, 64, 88, 70];
  return (
    <div className="relative h-full overflow-hidden rounded-2xl border border-white/[0.06] bg-black/30 p-4">
      <motion.div
        initial={{ opacity: 0, y: 16, rotate: -4 }}
        whileInView={{ opacity: 1, y: 0, rotate: -3 }}
        viewport={inView}
        transition={{ duration: 0.8, ease }}
        className="absolute left-5 top-4 h-[150px] w-[118px] rounded-sm bg-paper p-2.5 shadow-[0_12px_30px_-10px_rgb(0_0_0/0.8)]"
      >
        <p className="text-center font-court text-[12px] leading-none text-ink">परिवाद पत्र</p>
        <p className="mt-1 text-center font-mono text-[6.5px] uppercase tracking-[0.1em] text-ink-3">धारा 138 · NI Act</p>
        <div className="mt-2.5 space-y-[5px]">
          {lines.map((w, i) => (
            <motion.span
              key={i}
              className="block h-[3px] origin-left rounded-full bg-ink/25"
              style={{ width: `${w}%` }}
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={inView}
              transition={{ duration: 0.5, ease, delay: 0.4 + i * 0.12 }}
            />
          ))}
        </div>
        <p className="mt-3 text-right font-hand text-[10px] text-[#1d2a52]">अं. मिश्रा</p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, x: 16 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={inView}
        transition={{ duration: 0.7, ease, delay: 1.1 }}
        className="absolute bottom-4 right-4 w-[150px] rounded-2xl rounded-br-md bg-[#0d5e4a] p-2.5 shadow-[0_12px_30px_-10px_rgb(0_0_0/0.9)]"
      >
        <div className="flex items-center gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/20 text-white">
            <Play className="size-3 fill-current" />
          </span>
          <span className="flex h-4 flex-1 items-center gap-[2px]" aria-hidden>
            {WAVE.slice(0, 16).map((h, i) => (
              <span key={i} className="w-[2px] rounded-full bg-white/70" style={{ height: Math.max(3, h * 0.55) }} />
            ))}
          </span>
        </div>
        <p className="mt-1.5 text-[10.5px] leading-tight text-white/85">Agli tareekh 14 January · हिन्दी</p>
      </motion.div>
    </div>
  );
}

const STEPS = [
  { icon: Mic, title: "You speak.", line: "Hold fn and talk in Hindi, Hinglish or English. Wispr Flow types it.", visual: SpeakVisual },
  { icon: Scale, title: "Munshi checks the law.", line: "Every date and section is computed in code — never guessed by an AI.", visual: LawVisual },
  { icon: FileText, title: "Paper and client, done.", line: "A court-ready Hindi draft, and a voice note to the client in their language.", visual: PaperVisual },
];

export function ThreeSteps() {
  return (
    <section className="mx-auto max-w-[1320px] px-5 sm:px-8" aria-label="How Munshi works in three steps">
      <p className="ledger mb-8 max-w-[420px]">
        <b>In three steps</b> <span>Voice to paper</span>
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <motion.article
            key={s.title}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={inView}
            transition={{ duration: 0.8, ease, delay: i * 0.12 }}
            className="slab relative flex flex-col rounded-3xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-[40px] leading-none text-sindoor">{i + 1}</span>
              <s.icon className="size-5 text-brass" />
            </div>
            <div className="mt-5 h-[190px]">
              <s.visual />
            </div>
            <h3 className="mt-6 font-display text-[28px] leading-[1.05] text-fg">{s.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{s.line}</p>
            {i < STEPS.length - 1 && (
              <span className="absolute -right-[28px] top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-desk text-brass md:grid">
                <ArrowRight className="size-4" />
              </span>
            )}
          </motion.article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ one sentence */

const stage: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease } },
};
const chip: Variants = {
  hidden: { opacity: 0, x: -8 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease } },
};

function Stage({ n, title, tone = "plain", children, last = false }: { n: number; title: string; tone?: "plain" | "brass" | "sindoor" | "jade"; children: React.ReactNode; last?: boolean }) {
  return (
    <motion.div variants={stage} className="relative">
      <div className={cx("h-full rounded-2xl border p-5", tone === "sindoor" ? "border-sindoor/30 bg-sindoor/[0.05]" : tone === "jade" ? "border-jade/25 bg-jade/[0.04]" : tone === "brass" ? "border-brass/30 bg-brass/[0.05]" : "border-white/[0.08] bg-white/[0.02]")}>
        <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">
          <span className="grid size-5 place-items-center rounded-full border border-white/15 text-[10px] text-fg-2">{n}</span>
          {title}
        </p>
        <motion.div variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } } }} className="mt-4">
          {children}
        </motion.div>
      </div>
      {!last && (
        <>
          <span className="absolute -right-[26px] top-1/2 z-10 hidden size-8 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-desk text-brass lg:grid">
            <ArrowRight className="size-3.5" />
          </span>
          <span className="mx-auto my-1 grid size-8 place-items-center text-brass lg:hidden">
            <ArrowDown className="size-4" />
          </span>
        </>
      )}
    </motion.div>
  );
}

function Row({ k, v, note, hot }: { k: string; v: string; note?: string; hot?: boolean }) {
  return (
    <motion.div variants={chip} className={cx("flex items-baseline justify-between gap-3 border-b border-white/[0.06] py-2 last:border-0", hot && "text-sindoor")}>
      <span className={cx("text-[12.5px]", hot ? "text-sindoor" : "text-fg-3")}>{k}</span>
      <span className={cx("text-right font-mono text-[12.5px]", hot ? "text-sindoor" : "text-fg")}>
        {v}
        {note && <span className="ml-1.5 rounded bg-brass/15 px-1 text-[10.5px] text-brass">{note}</span>}
      </span>
    </motion.div>
  );
}

export function OneSentence() {
  return (
    <section className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8" aria-label="Follow one sentence">
      <p className="ledger mb-6 max-w-[420px]">
        <b>Example</b> <span>Follow one sentence</span>
      </p>
      <h2 className="display-md max-w-[760px] text-balance text-fg">
        One sentence in. <span className="serif-i text-brass">Two documents and a phone call</span> out.
      </h2>
      <motion.div initial="hidden" whileInView="show" viewport={inView} variants={{ show: { transition: { staggerChildren: 0.35 } } }} className="mt-12 grid gap-0 lg:grid-cols-4 lg:gap-5">
        <Stage n={1} title="What you said" tone="brass">
          <motion.p variants={chip} className="text-[15.5px] leading-relaxed text-fg">
            “Iska 138 ka complaint bana do, Lucknow CJM court, notice <span className="text-fg-3 line-through decoration-sindoor/70">12 October… nahi,</span>{" "}
            <span className="rounded bg-brass/20 px-1 text-brass-2">14 October</span> ko bheja tha, serve 18 ko hua.”
          </motion.p>
          <motion.p variants={chip} className="mt-3 flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">
            <AudioLines className="size-3.5 text-brass" /> spoken · Wispr Flow
          </motion.p>
        </Stage>
        <Stage n={2} title="What Munshi heard">
          <Row k="Document" v="Complaint · S.138" />
          <Row k="Court" v="Lucknow CJM" />
          <Row k="Notice sent" v="14 Oct" note="12 → 14" />
          <Row k="Served" v="18 Oct" />
          <motion.p variants={chip} className="mt-2 text-[12px] text-fg-3">
            Read back before saving: “14 October, sahi hai?”
          </motion.p>
        </Stage>
        <Stage n={3} title="What the law says" tone="sindoor">
          <Row k="15 days to pay end" v="2 Nov" />
          <Row k="Cause of action" v="3 Nov" />
          <Row k="Last date to file" v="3 Dec" />
          <Row k="Today" v="7 Dec" hot />
          <motion.div variants={chip} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-sindoor/50 px-2.5 py-1 font-mono text-[11.5px] uppercase tracking-[0.1em] text-sindoor">
            Late · 4 days
          </motion.div>
        </Stage>
        <Stage n={4} title="What you get" tone="jade" last>
          {[
            { icon: FileText, t: "परिवाद पत्र", s: "Complaint, court Hindi", deva: true },
            { icon: Gavel, t: "Delay condonation", s: "S.142 application, with the reason" },
            { icon: AudioLines, t: "Client voice note", s: "WhatsApp, in their language" },
          ].map((o) => (
            <motion.div key={o.t} variants={chip} className="flex items-center gap-3 border-b border-white/[0.06] py-2.5 last:border-0">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-jade/10 text-jade">
                <o.icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className={cx("block text-[14px] text-fg", o.deva && "font-court text-[15px]")}>{o.t}</span>
                <span className="block text-[12px] text-fg-3">{o.s}</span>
              </span>
            </motion.div>
          ))}
        </Stage>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------------------------ the 138 clock */

const CLOCK = [
  { t: "Cheque date", d: "10 Sep", gap: null, cite: null },
  { t: "Presented", d: "2 Oct", gap: "within 3 months", cite: "S.138(a)" },
  { t: "Bank memo", d: "5 Oct", gap: "bounces", cite: null },
  { t: "Notice sent", d: "14 Oct", gap: "within 30 days", cite: "S.138(b)" },
  { t: "Served", d: "18 Oct", gap: "delivered", cite: null },
  { t: "Cause of action", d: "3 Nov", gap: "+15 days to pay", cite: "S.138(c)" },
  { t: "Last date to file", d: "3 Dec", gap: "+1 month, first day out", cite: "S.142(1)(b) · Econ Antri", hot: true },
];

const TRUST = [
  { icon: CheckCheck, t: "Read back before saving" },
  { icon: CircleHelp, t: "Missing fact = a question" },
  { icon: Quote, t: "Every value shows its source" },
  { icon: PenLine, t: "Every document is a draft" },
];

export function Clock138() {
  return (
    <section id="trust" className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8" aria-label="The Section 138 clock">
      <p className="ledger mb-6 max-w-[420px]">
        <b>Trust</b> <span>Law in code</span>
      </p>
      <div className="grid items-end gap-6 lg:grid-cols-[1.3fr_1fr]">
        <h2 className="display-md text-balance text-fg">
          The Section 138 clock. <span className="serif-i text-brass">A model never sets it.</span>
        </h2>
        <p className="text-[15px] leading-relaxed text-fg-2">Each step below is TypeScript, unit-tested rule by rule. The dates are the Gupta case.</p>
      </div>

      {/* desktop: one track, seven stops */}
      <motion.ol
        initial="hidden"
        whileInView="show"
        viewport={inView}
        variants={{ show: { transition: { staggerChildren: 0.12 } } }}
        className="relative mt-14 hidden grid-cols-7 lg:grid"
      >
        <motion.span
          aria-hidden
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.4, ease } } }}
          className="absolute left-[7%] right-[7%] top-[84px] h-px origin-left bg-gradient-to-r from-white/20 via-brass/50 to-sindoor"
        />
        {CLOCK.map((c, i) => (
          <motion.li key={c.t} variants={stage} className="relative flex flex-col items-center px-1 text-center">
            <div className="flex h-[60px] flex-col justify-end">
              {c.gap && (
                <>
                  <span className={cx("text-[12.5px] leading-tight", c.hot ? "text-sindoor" : "text-brass")}>{c.gap}</span>
                  {c.cite && <span className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-fg-3">{c.cite}</span>}
                </>
              )}
            </div>
            <span
              className={cx(
                "relative z-10 mt-2.5 grid size-7 place-items-center rounded-full border font-mono text-[11px]",
                c.hot ? "border-sindoor bg-sindoor text-white shadow-[0_0_20px_#ff5b3a]" : "border-white/20 bg-desk text-fg-2",
              )}
            >
              {i + 1}
            </span>
            <span className={cx("mt-3 text-[14px] leading-tight", c.hot ? "text-fg" : "text-fg-2")}>{c.t}</span>
            <span className={cx("mt-1 font-mono text-[11px]", c.hot ? "text-sindoor" : "text-fg-3")}>{c.d}</span>
          </motion.li>
        ))}
      </motion.ol>

      {/* phone: the same clock, top to bottom */}
      <ol className="relative mt-10 space-y-0 border-l border-white/15 pl-6 lg:hidden">
        {CLOCK.map((c, i) => (
          <motion.li key={c.t} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={inView} transition={{ duration: 0.5, ease, delay: i * 0.05 }} className="relative pb-6 last:pb-0">
            <span className={cx("absolute -left-[37px] top-0 grid size-6 place-items-center rounded-full border font-mono text-[10px]", c.hot ? "border-sindoor bg-sindoor text-white" : "border-white/20 bg-desk text-fg-2")}>
              {i + 1}
            </span>
            {c.gap && (
              <p className={cx("text-[12px]", c.hot ? "text-sindoor" : "text-brass")}>
                {c.gap}
                {c.cite && <span className="ml-2 font-mono text-[10px] text-fg-3">{c.cite}</span>}
              </p>
            )}
            <p className="text-[15px] text-fg">
              {c.t} <span className={cx("ml-1 font-mono text-[12px]", c.hot ? "text-sindoor" : "text-fg-3")}>{c.d}</span>
            </p>
          </motion.li>
        ))}
      </ol>

      <div className="mt-12 flex flex-wrap gap-2.5">
        {TRUST.map((t) => (
          <span key={t.t} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.025] px-3.5 py-2 text-[13px] text-fg-2">
            <t.icon className="size-4 text-jade" /> {t.t}
          </span>
        ))}
      </div>
      <p className="mt-4 max-w-[880px] font-mono text-[11px] leading-relaxed text-fg-3">
        Also in code: a last day on a Sunday or court holiday moves to the next working day (S.10 General Clauses Act) · filing before the cause of action is
        premature (Yogendra Pratap Singh, 2014) · the court is where the payee&apos;s bank is (S.142(2)(a)) · CrPC 200 is shown as BNSS 223.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ search */

const LANES = [
  { icon: Sparkles, t: "Meaning", s: "multilingual embeddings, on the server", hit: "पंजाब नेशनल बैंक, हज़रतगंज" },
  { icon: Type, t: "Words", s: "full text · PNB → Punjab National Bank", hit: "Punjab National Bank" },
  { icon: Search, t: "Spelling", s: "trigrams catch typos and romanised Hindi", hit: "Hazratgunj ≈ Hazratganj" },
];

export function SearchLanes() {
  return (
    <section id="search" className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8" aria-label="How Ask Munshi searches">
      <p className="ledger mb-6 max-w-[420px]">
        <b>Ask Munshi</b> <span>Search by meaning</span>
      </p>
      <h2 className="display-md max-w-[820px] text-balance text-fg">
        Find one case in five hundred — <span className="serif-i text-brass">the way you remember it.</span>
      </h2>
      <motion.div
        initial="hidden"
        whileInView="show"
        viewport={inView}
        variants={{ show: { transition: { staggerChildren: 0.2 } } }}
        className="mt-12 grid items-center gap-4 lg:grid-cols-[0.9fr_auto_1.4fr_auto_1fr]"
      >
        <motion.div variants={stage} className="rounded-2xl border border-brass/35 bg-brass/[0.06] p-5">
          <p className="eyebrow">You ask</p>
          <p className="mt-2 text-[18px] leading-snug text-fg">“PNB Hazratganj wala cheque”</p>
        </motion.div>
        <motion.span variants={stage} className="grid place-items-center text-brass">
          <ArrowRight className="hidden size-5 lg:block" />
          <ArrowDown className="size-5 lg:hidden" />
        </motion.span>
        <motion.div variants={stage} className="space-y-2">
          {LANES.map((l) => (
            <div key={l.t} className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-brass">
                <l.icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] text-fg">{l.t}</span>
                <span className="block truncate text-[12px] text-fg-3">{l.s}</span>
              </span>
              <span className="hidden shrink-0 text-[12px] text-fg-2 sm:block">{l.hit}</span>
            </div>
          ))}
          <p className="flex items-center gap-1.5 pl-1 pt-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">
            <Waypoints className="size-3.5 text-brass" /> merged by rank fusion
          </p>
        </motion.div>
        <motion.span variants={stage} className="grid place-items-center text-jade">
          <ArrowRight className="hidden size-5 lg:block" />
          <ArrowDown className="size-5 lg:hidden" />
        </motion.span>
        <motion.div variants={stage} className="rounded-2xl border border-jade/30 bg-jade/[0.05] p-5">
          <p className="eyebrow">Top result</p>
          <p className="mt-2 font-display text-[26px] leading-tight text-fg">Gupta vs Verma</p>
          <p className="mt-2 text-[13px] leading-relaxed text-fg-2">
            [1] Meeting, 00:21 · “…cheque diya tha, number 004517… Punjab National Bank Hazratganj ka.”
          </p>
          <p className="mt-3 text-[12px] text-fg-3">Client files stay on the server. With a key, Claude answers from these sources only.</p>
        </motion.div>
      </motion.div>
    </section>
  );
}
