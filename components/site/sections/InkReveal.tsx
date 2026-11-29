"use client";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { useInView } from "../useInView";

const InkRevealScene = dynamic(() => import("../three/InkRevealScene"), { ssr: false });

const ease = [0.16, 1, 0.3, 1] as const;

export function InkReveal() {
  const [ref, inView] = useInView<HTMLDivElement>("150px");
  return (
    <section className="relative overflow-hidden py-28 sm:py-40" aria-label="Before and after">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_600px_at_70%_50%,rgb(214_173_98/0.08),transparent_70%)]" />
      <div className="relative mx-auto grid max-w-[1320px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div>
          <p className="ledger mb-8 max-w-[420px]">
            <b>§ 02</b> <span>From notes to a filing</span>
          </p>
          <motion.h2
            className="display-lg text-balance text-fg"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-15%" }}
            transition={{ duration: 1, ease }}
          >
            The same facts. <span className="serif-i text-brass">None</span> of the mess.
          </motion.h2>
          <p className="lede mt-7 max-w-[500px]">
            On the left of every advocate&apos;s desk: a register of half-remembered dates, crossed-out numbers and question marks. Munshi turns
            it into the paragraph a magistrate expects — every value tied to the line the client said it in, every date checked against the
            law before it reaches paper.
          </p>
          <ul className="mt-9 space-y-4 text-[15px] text-fg-2">
            {[
              ["12 → 14 Oct", "a self-correction is kept, the old value remembered"],
              ["“shayad 12 ko”", "an unsure date is flagged, not trusted"],
              ["03.12.2026", "the last date to file, computed — not guessed"],
            ].map(([k, v]) => (
              <li key={k} className="flex items-baseline gap-4 border-t border-white/[0.07] pt-4">
                <span className="w-[150px] shrink-0 font-mono text-[13px] text-brass">{k}</span>
                <span>{v}</span>
              </li>
            ))}
          </ul>
          <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.14em] text-fg-3">Move your pointer over the page →</p>
        </div>

        <div ref={ref} className="relative mx-auto w-full max-w-[600px]" data-cursor="hot">
          <div className="absolute -inset-6 -z-10 rounded-[28px] bg-black/50 blur-3xl" />
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[6px] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(255_255_255/0.06)]">
            <InkRevealScene active={inView} />
          </div>
          <div className="pointer-events-none absolute -bottom-4 -right-3 rotate-[-4deg] rounded-md border-2 border-jade/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-jade/90 backdrop-blur-sm">
            Court format · A4 · Hindi
          </div>
          <p className="sr-only">
            Typed draft: Paragraph 3, the cheque was presented on 02.10.2026 at State Bank of India, Gomti Nagar, Lucknow, and returned unpaid
            on 05.10.2026 for insufficient funds. Paragraph 4, legal notice sent on 14.10.2026 and served on 18.10.2026. Paragraph 5, cause of
            action arose on 03.11.2026; a 4-day delay is explained in a separate condonation application.
          </p>
        </div>
      </div>
    </section>
  );
}
