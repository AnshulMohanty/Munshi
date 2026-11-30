"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Motif } from "../Motif";
import { ArrowUpRight } from "lucide-react";

const ease = [0.16, 1, 0.3, 1] as const;

const NUMBERS = [
  { n: "4.98 cr", t: "cases pending in India's district courts", s: "National Judicial Data Grid" },
  { n: "43.05 lakh", t: "of them are cheque-bounce complaints under Section 138", s: "Lok Sabha reply, Dec 2024" },
  { n: "~1,326 days", t: "average life of a case", s: "DAKSH" },
  { n: "1 day", t: "late, and a complaint needs a condonation the court may refuse", s: "S.142(1)(b) NI Act" },
];

const LAUNCH = [
  ["Month 1", "One court campus, Lucknow", "Sit with five advocates and their munshis. Free. Templates reviewed by a practising advocate; holiday list loaded for that court."],
  ["Months 2–3", "The munshi network", "A munshi serves several advocates — the natural super-spreader. Bar WhatsApp groups and legal-aid panel lawyers (DLSA) next."],
  ["Months 3–6", "₹299 / month per advocate", "Free for the first 100. Cheaper than a week of per-page typing. Pay by UPI."],
  ["Months 6–12", "District by district", "UP, then MP, Rajasthan, Bihar. Then more case types where deadlines are strict: Order 37 summary suits, motor accident claims, rent."],
];

const METRICS = [
  ["Time from meeting to a filing-ready complaint", "under 15 minutes"],
  ["Limitation dates wrong in filed documents", "zero"],
  ["Advocates using it every week", "60% or more"],
  ["Client voice notes played", "70% or more"],
];

export function ImpactPage() {
  return (
    <div className="pb-24">
      <section className="relative overflow-hidden pb-16 pt-40 sm:pt-48">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_500px_at_30%_0%,rgb(255_91_58/0.08),transparent_70%)]" />
        <Motif size="clamp(120px, 15vw, 250px)">43,05,000</Motif>
        <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
          <p className="ledger mb-8 max-w-[420px]">
            <b>Impact</b> <span>Who it&apos;s for</span>
          </p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease }} className="display-xl max-w-[1100px] text-balance text-fg">
            For the advocate with fifty cheque cases and <span className="serif-i text-brass">one munshi.</span>
          </motion.h1>
          <p className="lede mt-8 max-w-[720px]">
            Solo and small-chamber advocates in Hindi-medium district courts — Uttar Pradesh, Madhya Pradesh, Bihar, Rajasthan, Haryana, Delhi — and
            the clerks who work with them. They draft every day, by dictation, in formal Hindi, against deadlines that do not forgive. Their clients,
            often traders and workers far from home, wait for a phone call that rarely comes.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="grid gap-px overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-4">
          {NUMBERS.map((x, i) => (
            <motion.div key={x.t} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease, delay: i * 0.06 }} className="bg-desk p-7">
              <p className="display-md tnum text-fg">{x.n}</p>
              <p className="mt-3 text-[14.5px] text-fg-2">{x.t}</p>
              <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.13em] text-fg-3">{x.s}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-28 grid max-w-[1320px] gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <p className="ledger mb-6 max-w-[360px]">
            <b>What changes</b> <span>For each person</span>
          </p>
          <ul className="space-y-6">
            {[
              ["The advocate", "Speaks instead of waiting on a typist. Gets the complaint, the condonation and the vakalatnama the same hour, with every date already checked."],
              ["The munshi", "Stops retyping and starts supervising: imports meetings, keeps the diary, and serves more advocates."],
              ["The client", "Hears after every hearing what happened and when to come — in Bengali, Odia, Tamil or Urdu — instead of chasing the vakeel."],
            ].map(([who, what]) => (
              <li key={who} className="border-t border-white/[0.07] pt-5">
                <p className="font-display text-[26px] text-fg">{who}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{what}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="ledger mb-6 max-w-[360px]">
            <b>Measure</b> <span>The pilot&apos;s targets</span>
          </p>
          <div className="overflow-hidden rounded-2xl border border-white/[0.07]">
            {METRICS.map(([a, b]) => (
              <div key={a} className="flex items-center justify-between gap-4 border-b border-white/[0.06] px-5 py-4 last:border-0">
                <span className="text-[14px] text-fg-2">{a}</span>
                <span className="font-mono text-[13px] text-brass">{b}</span>
              </div>
            ))}
          </div>
          <p className="mt-6 text-[13.5px] leading-relaxed text-fg-3">
            The main risk is legal accuracy. That is why the law is code, citations are whitelisted, every value shows its source, and every document is a
            draft the advocate approves.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-8 max-w-[360px]">
          <b>Launch</b> <span>The plan</span>
        </p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {LAUNCH.map(([when, title, body], i) => (
            <motion.div key={when} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease, delay: i * 0.07 }} className="slab rounded-2xl p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-sindoor">{when}</p>
              <p className="mt-3 font-display text-[24px] leading-tight text-fg">{title}</p>
              <p className="mt-3 text-[13.5px] leading-relaxed text-fg-2">{body}</p>
            </motion.div>
          ))}
        </div>
        <Link href="/app" className="btn-brass mt-14 inline-flex h-12 items-center gap-2 rounded-full pl-6 pr-5 text-[15px] font-medium">
          Open the demo chamber <ArrowUpRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
