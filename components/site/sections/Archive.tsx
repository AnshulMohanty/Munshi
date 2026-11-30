"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/client/scroll";
import { archive } from "../three/ArchiveScene";
import { useInView } from "../useInView";

const ArchiveScene = dynamic(() => import("../three/ArchiveScene"), { ssr: false });

const BEATS: { from: number; to: number; big?: string; line: React.ReactNode; note?: string }[] = [
  {
    from: 0.03,
    to: 0.22,
    big: "43,05,000",
    line: <>cheque-bounce cases are stuck in India&apos;s courts.</>,
    note: "Section 138, NI Act · Lok Sabha, Dec 2024",
  },
  {
    from: 0.26,
    to: 0.45,
    big: "3½ years",
    line: <>for one bounced cheque to reach an end.</>,
    note: "Average: 1,326 days · DAKSH",
  },
  {
    from: 0.49,
    to: 0.68,
    line: (
      <>
        It still starts with a <span className="serif-i text-brass">voice.</span>
        <br />
        The advocate dictates. The munshi writes. A typist retypes.
      </>
    ),
    note: "Then someone checks every page, by hand",
  },
  {
    from: 0.72,
    to: 0.9,
    line: (
      <>
        Miss one date by one day —
        <br />
        <span className="serif-i text-sindoor">the case is thrown out.</span>
      </>
    ),
    note: "Complaint within one month of the cause of action · S.142(1)(b)",
  },
];

export function Archive() {
  const section = useRef<HTMLElement>(null);
  const [stageRef, inView] = useInView<HTMLDivElement>("100px");
  const beats = useRef<(HTMLDivElement | null)[]>([]);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  // only the WebGL scene (client-only) reads this, so server and client markup still match
  const [rich] = useState(() => typeof window !== "undefined" && window.innerWidth >= 900 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        archive.p = self.progress;
      },
    });
    let raf = 0;
    let shown = 0;
    const loop = () => {
      shown += (archive.p - shown) * 0.12;
      const p = shown;
      BEATS.forEach((b, i) => {
        const node = beats.current[i];
        if (!node) return;
        const fadeIn = Math.min(1, Math.max(0, (p - b.from) / 0.05));
        const fadeOut = Math.min(1, Math.max(0, (b.to - p) / 0.05));
        const o = Math.min(fadeIn, fadeOut);
        node.style.opacity = String(o);
        node.style.transform = `translate3d(0, ${(1 - fadeIn) * 40 - (1 - fadeOut) * 40}px, 0)`;
        node.style.filter = `blur(${(1 - o) * 8}px)`;
      });
      if (counter.current) {
        const k = Math.min(1, Math.max(0, (p - 0.02) / 0.14));
        counter.current.textContent = Math.round(4305000 * (1 - Math.pow(1 - k, 3))).toLocaleString("en-IN");
      }
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (fade.current) fade.current.style.opacity = String(Math.min(1, Math.max(0, (p - 0.93) / 0.07)));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      st.kill();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={section} className="relative h-[560vh] bg-[#0b0a0a]" aria-label="The problem">
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <ArchiveScene active={inView} rich={rich} />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgb(11_10_10/0.75))]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#0b0a0a] to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#0b0a0a] via-[#0b0a0a]/80 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[70%] bg-gradient-to-r from-[#0b0a0a]/85 via-[#0b0a0a]/40 to-transparent" />

        <div className="absolute left-5 top-28 sm:left-8">
          <p className="ledger w-[220px]">
            <b>§ 01</b> <span>The problem</span>
          </p>
        </div>

        {BEATS.map((b, i) => (
          <div
            key={i}
            ref={(n) => {
              beats.current[i] = n;
            }}
            className="pointer-events-none absolute inset-x-0 bottom-[13vh] mx-auto max-w-[1320px] px-5 opacity-0 sm:px-8"
          >
            <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.2em] text-fg-3">
              <span className="text-sindoor">0{i + 1}</span> / 04
            </p>
            {b.big && (
              <p className="display-xl tnum text-fg [text-shadow:0_4px_40px_rgb(0_0_0/0.9)]">
                {i === 0 ? <span ref={counter}>0</span> : b.big}
              </p>
            )}
            <p className={`${b.big ? "mt-3 display-md text-fg" : "display-lg text-fg"} max-w-[900px] text-balance [text-shadow:0_2px_30px_rgb(0_0_0/0.9)]`}>{b.line}</p>
            {b.note && <p className="mt-5 font-mono text-[11.5px] uppercase tracking-[0.14em] text-fg-2">{b.note}</p>}
          </div>
        ))}

        <div ref={fade} className="pointer-events-none absolute inset-0 bg-desk opacity-0" />
        <div className="absolute inset-x-5 bottom-8 h-px bg-white/10 sm:inset-x-8">
          <div ref={bar} className="h-px origin-left bg-brass/70" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>
    </section>
  );
}
