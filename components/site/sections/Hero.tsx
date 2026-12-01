"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useInView } from "../useInView";
import { useEffect, useState } from "react";

const SPOKEN = "“Iska 138 ka complaint bana do, Lucknow CJM court, notice 14 October ko bheja tha, serve 18 ko hua…”";

/** What the advocate said, typing out while the munshi's pen writes it in court Hindi. */
function Dictation() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = setTimeout(() => {
      const t = setInterval(() => setN((x) => (x >= SPOKEN.length ? (clearInterval(t), x) : x + 1)), 38);
    }, 900);
    return () => clearTimeout(start);
  }, []);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.7, ease }}
      className="glass-panel pointer-events-none absolute bottom-[76px] left-[max(calc(77%-230px),660px)] z-10 hidden w-[min(460px,calc(100vw-700px))] rounded-2xl px-4 py-3 xl:block"
    >
      <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-brass">
        <span className="bars flex h-3 items-center text-brass">
          <span /><span /><span /><span />
        </span>
        Spoken via Wispr Flow <span className="text-fg-3">· written in court Hindi →</span>
      </p>
      <p className="mt-1.5 min-h-[44px] text-[13.5px] leading-relaxed text-fg">
        {SPOKEN.slice(0, n)}
        <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-brass" />
      </p>
    </motion.div>
  );
}

const HeroScene = dynamic(() => import("../three/HeroScene"), { ssr: false });

const ease = [0.16, 1, 0.3, 1] as const;

function Line({ children, delay }: { children: React.ReactNode; delay: number }) {
  return (
    <span className="word-mask block">
      <motion.span className="block" initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 1.1, ease, delay }}>
        {children}
      </motion.span>
    </span>
  );
}

export function Hero() {
  const [ref, inView] = useInView<HTMLElement>("0px");
  return (
    <section ref={ref} className="relative isolate h-[100svh] min-h-[700px] overflow-hidden">
      {/* the desk lamp */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(1100px_700px_at_72%_38%,rgb(214_173_98/0.13),transparent_65%),radial-gradient(800px_500px_at_10%_110%,rgb(255_91_58/0.07),transparent_70%)]" />
      <div className="pointer-events-none absolute right-[6%] top-[22%] -z-10 hidden h-[62%] w-[38%] rounded-[50%] bg-black/60 blur-[90px] lg:block" />
      <div className="absolute inset-0">
        <HeroScene active={inView} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-desk via-desk/85 to-transparent lg:hidden" />
      <Dictation />

      <div className="relative z-10 mx-auto flex h-full max-w-[1320px] flex-col justify-end px-5 pb-[12vh] pt-24 sm:px-8 lg:justify-center lg:pb-6">
        <motion.p className="ledger mb-7 max-w-[560px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.2 }}>
          <span>Voice-first court clerk</span>
          <b>§ 138 NI Act</b>
        </motion.p>
        <h1 className="display-xl max-w-[820px] text-fg">
          <Line delay={0.25}>The munshi who</Line>
          <Line delay={0.36}>never misses</Line>
          <Line delay={0.47}>
            a <span className="serif-i text-sindoor">tareekh.</span>
          </Line>
        </h1>
        <motion.p
          className="lede mt-8 max-w-[540px]"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease, delay: 0.75 }}
        >
          Speak in Hindi, Hinglish or English. Munshi drafts the court-ready Hindi complaint, checks every limitation date in code,
          and tells your client what happened — in their own language.
        </motion.p>
        <motion.div
          className="mt-9 flex flex-wrap items-center gap-3"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease, delay: 0.9 }}
        >
          <Link href="/app" className="btn-brass group inline-flex h-12 items-center gap-2 rounded-full pl-6 pr-5 text-[15px] font-medium">
            Open the demo chamber
            <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
          <Link href="/how-it-works" className="btn-ghost group inline-flex h-12 items-center gap-2 rounded-full px-5 text-[15px]">
            How it works
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>
        <motion.p
          className="mt-6 max-w-[520px] font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-fg-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.2 }}
        >
          Built on Wispr Flow + Notetaker · runs with no API keys · 22 languages for clients
        </motion.p>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 border-t border-white/[0.06] bg-gradient-to-t from-desk to-transparent">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-5 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-3 sm:px-8">
          <span>
            <span className="text-fg-2">43,05,000</span> cheque-bounce cases pending · Lok Sabha, Dec 2024
          </span>
          <span className="hidden items-center gap-2 sm:flex">
            Scroll <span className="inline-block h-6 w-px animate-pulse bg-fg-3" />
          </span>
        </div>
      </div>
    </section>
  );
}
