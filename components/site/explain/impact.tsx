"use client";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView } from "motion/react";
import { ArrowRight, BadgeIndianRupee, CalendarCheck2, Clock3, Gavel, Languages, PenLine, Smartphone, Users } from "lucide-react";
import { cx } from "@/components/ui/bits";

const ease = [0.16, 1, 0.3, 1] as const;
const inView = { once: true, margin: "-80px" } as const;

/* ------------------------------------------------------------------ count-up */

/** A number that counts up, in Indian grouping, the first time it scrolls into view. */
export function CountUp({ to, duration = 2.2, className }: { to: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const c = animate(0, to, { duration, ease, onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [seen, to, duration]);
  return (
    <span ref={ref} className={cx("tnum", className)} aria-label={to.toLocaleString("en-IN")}>
      {n.toLocaleString("en-IN")}
    </span>
  );
}

/* ------------------------------------------------------------------ waffle */

/**
 * 100 squares = every case pending in India's district courts (4.98 crore; one square ≈ 5 lakh).
 * Cheque bounce is 43.05 lakh ≈ 8.64 squares, so eight are full and the ninth is 64% filled.
 */
const SHARE = 4305000 / 49800000; // 0.0864

export function Waffle() {
  const [hover, setHover] = useState<"s138" | "rest" | null>(null);
  const full = Math.floor(SHARE * 100);
  const part = SHARE * 100 - full;
  return (
    <figure className="slab rounded-3xl p-6 sm:p-8" aria-label="About 9 in every 100 cases pending in district courts are cheque-bounce cases">
      <p className="eyebrow">Of every 100 cases pending in district courts</p>
      <p className="mt-3 font-display text-[clamp(30px,3.2vw,46px)] leading-[1.02] text-fg">
        About <span className="text-sindoor">1 in 12</span> is a bounced cheque.
      </p>
      <div className="mt-7 grid gap-8 sm:grid-cols-[minmax(0,300px)_1fr] sm:items-end">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={inView}
          variants={{ show: { transition: { staggerChildren: 0.012 } } }}
          className="grid w-full max-w-[300px] grid-cols-10 gap-[3px]"
          onMouseLeave={() => setHover(null)}
        >
          {Array.from({ length: 100 }, (_, i) => {
            const isFull = i < full;
            const isPart = i === full;
            const kind = isFull || isPart ? "s138" : "rest";
            return (
              <motion.span
                key={i}
                variants={{ hidden: { opacity: 0, scale: 0.4 }, show: { opacity: 1, scale: 1, transition: { duration: 0.35, ease } } }}
                onMouseEnter={() => setHover(kind)}
                className={cx(
                  "relative aspect-square overflow-hidden rounded-[4px] transition-opacity",
                  isFull ? "bg-sindoor" : "bg-white/[0.09]",
                  hover && hover !== kind && "opacity-35",
                )}
              >
                {isPart && <span className="absolute inset-y-0 left-0 bg-sindoor" style={{ width: `${part * 100}%` }} />}
              </motion.span>
            );
          })}
        </motion.div>
        <div className="space-y-4">
          <div className={cx("transition-opacity", hover === "rest" && "opacity-40")}>
            <p className="flex items-center gap-2 text-[13px] text-fg-2">
              <span className="size-3 rounded-[3px] bg-sindoor" /> Cheque bounce · Section 138
            </p>
            <p className="mt-1 font-display text-[28px] leading-none text-fg tnum">43.05 lakh</p>
          </div>
          <div className={cx("transition-opacity", hover === "s138" && "opacity-40")}>
            <p className="flex items-center gap-2 text-[13px] text-fg-2">
              <span className="size-3 rounded-[3px] bg-white/[0.18]" /> Every other case
            </p>
            <p className="mt-1 font-display text-[28px] leading-none text-fg tnum">4.55 crore</p>
          </div>
          <p className="font-mono text-[10.5px] leading-relaxed text-fg-3">One square ≈ 5 lakh cases · NJDG (4.98 crore pending) · Lok Sabha reply, Dec 2024</p>
        </div>
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ time on one scale */

const CASE_DAYS = 1326;
const MUNSHI_DAYS = 15 / (24 * 60); // 15 minutes, in days

export function TimeScale() {
  const ticks = [0, 365, 730, 1095];
  return (
    <figure className="slab rounded-3xl p-6 sm:p-8" aria-label="A case lasts about 1,326 days; Munshi's drafting target is under 15 minutes">
      <p className="eyebrow">Time, on one scale</p>
      <p className="mt-3 font-display text-[clamp(30px,3.2vw,46px)] leading-[1.02] text-fg">
        Courts set the pace. <span className="serif-i text-brass">The paperwork shouldn&apos;t add a day.</span>
      </p>

      <div className="mt-8 space-y-7">
        <div title="About 1,326 days — average life of a case (DAKSH)">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13.5px] text-fg-2">A case, start to end</span>
            <span className="font-display text-[26px] leading-none text-fg tnum">~1,326 days</span>
          </div>
          <div className="relative mt-3 h-2.5 rounded-full bg-white/[0.05]">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={inView}
              transition={{ duration: 1.8, ease }}
              className="absolute inset-y-0 left-0 w-full origin-left rounded-[4px] bg-fg-2/70"
            />
          </div>
        </div>

        <div title="Pilot target: client meeting to a filing-ready complaint in under 15 minutes">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13.5px] text-fg-2">Meeting → filing-ready complaint, with Munshi</span>
            <span className="font-display text-[26px] leading-none text-brass tnum">&lt; 15 min</span>
          </div>
          <div className="relative mt-3 h-2.5 rounded-full bg-white/[0.05]">
            <span className="absolute inset-y-0 left-0 rounded-[4px] bg-brass" style={{ width: `max(2px, ${(MUNSHI_DAYS / CASE_DAYS) * 100}%)` }} />
            <motion.span
              aria-hidden
              className="absolute left-0 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brass"
              animate={{ boxShadow: ["0 0 0 0 rgb(214 173 98 / 0.6)", "0 0 0 10px rgb(214 173 98 / 0)"] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
          </div>
        </div>

        <div className="relative h-5 font-mono text-[10.5px] text-fg-3">
          {ticks.map((t, i) => (
            <span key={t} className="absolute -translate-x-1/2 first:translate-x-0" style={{ left: `${(t / CASE_DAYS) * 100}%` }}>
              {i === 0 ? "0" : `${i} yr`}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-fg-3">
        On this scale, Munshi&apos;s fifteen minutes is a hairline. But a complaint filed one day late needs a condonation the court may refuse (S.142(1)(b)) —
        so the dates are what Munshi guards. Sources: DAKSH; pilot target.
      </p>
    </figure>
  );
}

/* ------------------------------------------------------------------ people */

const PEOPLE = [
  {
    icon: Gavel,
    who: "The advocate",
    before: "Dictates, waits a day for the typist, proofreads every date.",
    after: "Speaks once. Gets the complaint in minutes, every date already checked.",
  },
  {
    icon: PenLine,
    who: "The munshi",
    before: "Retypes drafts and keeps the diary by hand.",
    after: "Imports meetings, supervises — and serves more advocates.",
  },
  {
    icon: Smartphone,
    who: "The client",
    before: "Calls the vakeel after every date: “kya hua?”",
    after: "Gets a voice note after every hearing, in their own language.",
  },
];

export function People() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {PEOPLE.map((p, i) => (
        <motion.article
          key={p.who}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={inView}
          transition={{ duration: 0.8, ease, delay: i * 0.1 }}
          className="slab flex flex-col rounded-3xl p-6"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-brass/10 text-brass ring-1 ring-brass/25">
            <p.icon className="size-5" />
          </span>
          <h3 className="mt-5 font-display text-[28px] leading-none text-fg">{p.who}</h3>
          <div className="mt-6 rounded-xl border border-white/[0.06] bg-black/20 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">Today</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-fg-3">{p.before}</p>
          </div>
          <span className="mx-auto my-2 grid size-7 place-items-center rounded-full border border-white/10 text-brass">
            <ArrowRight className="size-3.5 rotate-90" />
          </span>
          <div className="rounded-xl border border-brass/25 bg-brass/[0.06] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-brass">With Munshi</p>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-fg">{p.after}</p>
          </div>
        </motion.article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ reach */

const REACH = [
  { icon: Users, n: "4.7 lakh", t: "advocates enrolled in Uttar Pradesh alone", s: "Bar Council of India, Nov 2024" },
  { icon: Gavel, n: "43.05 lakh", t: "cheque-bounce cases waiting", s: "Lok Sabha reply, Dec 2024" },
  { icon: BadgeIndianRupee, n: "₹299", t: "per advocate per month · first 100 free", s: "Pay by UPI" },
  { icon: Languages, n: "22", t: "Indian languages for client updates", s: "Every scheduled language" },
];

export function Reach() {
  return (
    <div className="grid gap-px overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-4">
      {REACH.map((x, i) => (
        <motion.div
          key={x.t}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={inView}
          transition={{ duration: 0.8, ease, delay: i * 0.06 }}
          className="bg-desk p-6 sm:p-7"
        >
          <x.icon className="size-5 text-brass" />
          <p className="mt-5 font-display text-[clamp(34px,3.4vw,50px)] leading-none text-fg tnum">{x.n}</p>
          <p className="mt-3 text-[14.5px] leading-snug text-fg-2">{x.t}</p>
          <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.13em] text-fg-3">{x.s}</p>
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ roadmap */

const ROAD = [
  { when: "Month 1", t: "Lucknow", s: "Five advocates and their munshis, free. Templates reviewed by a practising advocate." },
  { when: "Months 2–3", t: "The munshi network", s: "One munshi serves many advocates. Then bar WhatsApp groups and DLSA panel lawyers." },
  { when: "Months 3–6", t: "₹299 / month", s: "Free for the first 100. Less than a week of per-page typing. UPI." },
  { when: "Months 6–12", t: "District by district", s: "UP → MP, Rajasthan, Bihar. Then more case types with strict clocks." },
];

export function Roadmap() {
  return (
    <motion.ol
      initial="hidden"
      whileInView="show"
      viewport={inView}
      variants={{ show: { transition: { staggerChildren: 0.18 } } }}
      className="relative grid gap-8 border-l border-white/10 pl-7 md:grid-cols-4 md:gap-5 md:border-l-0 md:pl-0"
    >
      <motion.span
        aria-hidden
        variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.6, ease } } }}
        className="absolute left-0 right-0 top-[9px] hidden h-[2px] origin-left rounded-full bg-gradient-to-r from-sindoor via-brass to-jade md:block"
      />
      {ROAD.map((r, i) => (
        <motion.li
          key={r.when}
          variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } } }}
          className="relative"
        >
          <span
            className={cx(
              "absolute -left-[36px] top-0.5 size-[18px] rounded-full border-[3px] border-desk md:static md:block",
              i === 0 ? "bg-sindoor shadow-[0_0_16px_#ff5b3a]" : i === ROAD.length - 1 ? "bg-jade" : "bg-brass",
            )}
          />
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-sindoor md:mt-5">{r.when}</p>
          <p className="mt-2 font-display text-[26px] leading-tight text-fg">{r.t}</p>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{r.s}</p>
        </motion.li>
      ))}
    </motion.ol>
  );
}

/* ------------------------------------------------------------------ pilot targets */

function Meter({ value }: { value: number }) {
  return (
    <div className="relative mt-4 h-2 rounded-full bg-white/[0.07]" role="img" aria-label={`target ${value}%`}>
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: `${value}%` }}
        viewport={inView}
        transition={{ duration: 1.3, ease, delay: 0.2 }}
        className="absolute inset-y-0 left-0 rounded-[4px] bg-brass"
      />
    </div>
  );
}

const TARGETS = [
  { icon: Clock3, n: "< 15 min", t: "from client meeting to a filing-ready complaint" },
  { icon: CalendarCheck2, n: "0", t: "limitation dates wrong in filed documents" },
  { icon: Users, n: "60%+", t: "of pilot advocates use it every week", meter: 60 },
  { icon: Smartphone, n: "70%+", t: "of client voice notes are played", meter: 70 },
];

export function Targets() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {TARGETS.map((x, i) => (
        <motion.div
          key={x.t}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={inView}
          transition={{ duration: 0.8, ease, delay: i * 0.07 }}
          className="slab flex flex-col rounded-2xl p-6"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">Target</span>
            <x.icon className="size-4 text-brass" />
          </div>
          <p className="mt-4 font-display text-[44px] leading-none text-fg tnum">{x.n}</p>
          <p className="mt-3 text-[14px] leading-snug text-fg-2">{x.t}</p>
          {x.meter ? <Meter value={x.meter} /> : <div className="mt-4 h-2" />}
        </motion.div>
      ))}
    </div>
  );
}
