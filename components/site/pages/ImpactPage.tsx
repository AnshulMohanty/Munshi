"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { CountUp, People, Reach, Roadmap, Targets, TimeScale, Waffle } from "../explain/impact";

const ease = [0.16, 1, 0.3, 1] as const;

const SAFEGUARDS = ["Law is code, unit-tested", "Only whitelisted sections", "Every value shows its source", "Every document is a draft the advocate approves"];

export function ImpactPage() {
  return (
    <div className="pb-24">
      {/* hero */}
      <section className="relative overflow-hidden pb-16 pt-40 sm:pt-48">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_500px_at_70%_10%,rgb(255_91_58/0.10),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1320px] items-end gap-12 px-5 sm:px-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="ledger mb-8 max-w-[420px]">
              <b>Impact</b> <span>Who it&apos;s for</span>
            </p>
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease }} className="display-xl text-balance text-fg">
              For the advocate with fifty cheque cases and <span className="serif-i text-brass">one munshi.</span>
            </motion.h1>
            <p className="lede mt-8 max-w-[560px]">
              Solo advocates in Hindi-medium district courts, the munshis who work with them, and the clients who wait for news.
            </p>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease, delay: 0.2 }}
            className="relative overflow-hidden rounded-3xl border border-sindoor/25 bg-gradient-to-b from-sindoor/[0.09] to-transparent p-7 sm:p-9"
          >
            <p className="eyebrow">Waiting in India&apos;s courts today</p>
            <p className="mt-4 font-display text-[clamp(52px,6.4vw,96px)] leading-[0.9] text-fg">
              <CountUp to={4305000} />
            </p>
            <p className="mt-4 text-[16px] leading-snug text-fg-2">cheque-bounce cases under Section 138 of the NI Act.</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/[0.08] pt-5 text-[13px] text-fg-3">
              <span>
                <span className="text-fg">3½ years</span> each, on average
              </span>
              <span>
                <span className="text-sindoor">1 day</span> late can end one
              </span>
            </div>
            <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.13em] text-fg-3">Lok Sabha reply, Dec 2024 · DAKSH</p>
          </motion.div>
        </div>
      </section>

      {/* the size of it */}
      <section className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="grid gap-4 lg:grid-cols-2">
          <Waffle />
          <TimeScale />
        </div>
      </section>

      {/* people */}
      <section className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-6 max-w-[420px]">
          <b>What changes</b> <span>For each person</span>
        </p>
        <h2 className="display-md mb-12 max-w-[760px] text-balance text-fg">
          Three people. <span className="serif-i text-brass">One less phone call</span> each day.
        </h2>
        <People />
      </section>

      {/* reach */}
      <section className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-6 max-w-[420px]">
          <b>How many</b> <span>The first market</span>
        </p>
        <Reach />
      </section>

      {/* launch */}
      <section className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-6 max-w-[420px]">
          <b>Launch</b> <span>The plan</span>
        </p>
        <h2 className="display-md mb-14 max-w-[760px] text-balance text-fg">
          One court campus first. <span className="serif-i text-brass">Then district by district.</span>
        </h2>
        <Roadmap />
      </section>

      {/* targets */}
      <section className="mx-auto mt-28 max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mb-6 max-w-[420px]">
          <b>Measure</b> <span>The pilot&apos;s targets</span>
        </p>
        <Targets />
        <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-jade/25 bg-jade/[0.04] p-5 sm:flex-row sm:items-center">
          <span className="flex shrink-0 items-center gap-2.5 text-[15px] text-fg">
            <ShieldCheck className="size-5 text-jade" /> The main risk is legal accuracy.
          </span>
          <span className="flex flex-wrap gap-2">
            {SAFEGUARDS.map((s) => (
              <span key={s} className="rounded-full border border-white/10 px-3 py-1 text-[12.5px] text-fg-2">
                {s}
              </span>
            ))}
          </span>
        </div>
        <Link href="/app" className="btn-brass mt-14 inline-flex h-12 items-center gap-2 rounded-full pl-6 pr-5 text-[15px] font-medium">
          Open the demo chamber <ArrowUpRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
