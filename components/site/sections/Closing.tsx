"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { Mark } from "@/components/brand/Logo";

const ease = [0.16, 1, 0.3, 1] as const;

const STATS = [
  { n: "43.05 lakh", t: "Section 138 cases pending", s: "Lok Sabha, Dec 2024" },
  { n: "~15 min", t: "from meeting to a filing-ready complaint", s: "pilot target, vs. a day at the typist" },
  { n: "0", t: "wrong limitation dates — computed, not typed", s: "52+ unit-tested rules" },
  { n: "22", t: "languages a client can be told in", s: "Eighth Schedule" },
];

export function Closing() {
  return (
    <>
      <section className="relative pb-28 pt-8 sm:pb-36 sm:pt-10" aria-label="Impact">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <p className="ledger mb-10 max-w-[480px]">
            <b>§ 07</b> <span>Why it matters</span>
          </p>
          <div className="grid gap-px overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((x, i) => (
              <motion.div
                key={x.t}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.9, ease, delay: i * 0.08 }}
                className="bg-desk p-7"
              >
                <p className="display-md tnum text-fg">{x.n}</p>
                <p className="mt-3 text-[14.5px] leading-snug text-fg-2">{x.t}</p>
                <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.13em] text-fg-3">{x.s}</p>
              </motion.div>
            ))}
          </div>
          <p className="lede mt-12 max-w-[760px]">
            It starts with the advocate who handles fifty cheque cases with one munshi and a typist under a tree. Munshi keeps the way they
            already work — speaking — and removes the waiting, the retyping, and the one-day mistakes that end cases.
          </p>
          <Link href="/impact" className="mt-6 inline-flex items-center gap-1.5 text-[14px] text-brass hover:text-brass-2">
            Who it&apos;s for, the launch plan, and what it depends on <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-white/[0.06] py-32 sm:py-44" aria-label="Open the demo">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_500px_at_50%_100%,rgb(214_173_98/0.16),transparent_70%)]" />
        <div className="relative mx-auto max-w-[1100px] px-5 text-center sm:px-8">
          <motion.div initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 1, ease }} className="mx-auto mb-10 w-fit">
            <Mark size={84} />
          </motion.div>
          <h2 className="display-xl text-balance text-fg">
            बोलिए। <span className="serif-i text-brass">Munshi</span> likhega.
          </h2>
          <p className="lede mx-auto mt-8 max-w-[560px]">
            A private demo chamber opens with 39 real-looking cases, today&apos;s hearings and sample Notetaker meetings. Hold fn and talk to it.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/app" className="btn-brass group inline-flex h-14 items-center gap-2 rounded-full pl-7 pr-6 text-[16px] font-medium">
              Open the demo chamber
              <ArrowUpRight className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link href="/how-it-works" className="btn-ghost inline-flex h-14 items-center rounded-full px-6 text-[16px]">
              Read how it works
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
