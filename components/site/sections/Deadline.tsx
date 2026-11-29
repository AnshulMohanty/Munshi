"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";

/**
 * The Gupta case on a ribbon of dates. Scroll moves "today" from the cause of action to 7 December;
 * when it passes the last date, the stamp comes down.
 */

const DAY = 86_400_000;
const START = Date.UTC(2026, 8, 6); // 6 Sep
const END = Date.UTC(2026, 11, 12); // 12 Dec
const pos = (iso: string) => ((Date.parse(iso) - START) / (END - START)) * 100;

const NODES = [
  { d: "2026-09-10", label: "Cheque dated", sub: "10 Sep", tier: 0 },
  { d: "2026-10-02", label: "Presented", sub: "2 Oct", tier: 1 },
  { d: "2026-10-05", label: "Bounced", sub: "5 Oct", tier: 0 },
  { d: "2026-10-14", label: "Notice sent", sub: "14 Oct", tier: 1 },
  { d: "2026-10-18", label: "Served", sub: "18 Oct", tier: 0 },
  { d: "2026-11-02", label: "15 days to pay end", sub: "2 Nov", tier: 1 },
  { d: "2026-11-03", label: "Cause of action", sub: "3 Nov", tier: 0 },
  { d: "2026-12-03", label: "Last date to file", sub: "3 Dec", tier: 1, hot: true },
];

const TODAY_FROM = Date.parse("2026-11-20");
const TODAY_TO = Date.parse("2026-12-07");

export function Deadline() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const todayMs = useTransform(scrollYProgress, [0.1, 0.75], [TODAY_FROM, TODAY_TO], { clamp: true });
  const left = useTransform(todayMs, (t) => `${((t - START) / (END - START)) * 100}%`);
  const [late, setLate] = useState(false);
  const [label, setLabel] = useState("20 Nov");

  useMotionValueEvent(todayMs, "change", (t) => {
    setLate(t > Date.parse("2026-12-03") + DAY * 0.5);
    setLabel(new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }));
  });
  const daysLeft = useTransform(todayMs, (t) => Math.round((Date.parse("2026-12-03") - t) / DAY));
  const [left2, setLeft2] = useState(13);
  useMotionValueEvent(daysLeft, "change", (v) => setLeft2(v));

  return (
    <section ref={ref} className="relative h-[300vh]" aria-label="Deadline guardian">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 transition-colors duration-700" style={{ background: late ? "radial-gradient(900px 500px at 70% 60%, rgb(255 91 58 / 0.10), transparent 70%)" : "radial-gradient(900px 500px at 70% 60%, rgb(214 173 98 / 0.06), transparent 70%)" }} />
        <div className="relative mx-auto w-full max-w-[1320px] px-5 sm:px-8">
          <p className="ledger mb-8 max-w-[480px]">
            <b>§ 04</b> <span>The Deadline Guardian</span>
          </p>
          <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
            <h2 className="display-lg text-balance text-fg">
              It counts the days <span className="serif-i text-brass">so a case never dies</span> on a technicality.
            </h2>
            <p className="lede max-w-[440px]">
              Section 138 runs on a strict clock: 30 days to send notice, 15 days to pay, one month to file. Munshi computes every date —
              Sundays and court holidays included — and the moment one is missed, it says so and drafts the remedy.
            </p>
          </div>

          {/* the ribbon */}
          <div className="relative mt-20 h-[220px] select-none">
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
            <div
              className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-gradient-to-r from-brass/0 via-brass/60 to-brass"
              style={{ left: `${pos("2026-11-03")}%`, width: `${pos("2026-12-03") - pos("2026-11-03")}%` }}
            />
            {NODES.map((n) => (
              <div key={n.d} className="absolute top-1/2" style={{ left: `${pos(n.d)}%` }}>
                <span
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    n.hot ? "size-3.5 bg-sindoor shadow-[0_0_18px_#ff5b3a]" : "size-2 bg-fg-2"
                  }`}
                />
                <div className={`absolute -translate-x-1/2 whitespace-nowrap text-center ${n.tier ? "top-6" : "bottom-6"}`}>
                  <p className={`font-mono text-[11px] uppercase tracking-[0.12em] ${n.hot ? "text-sindoor" : "text-fg-3"}`}>{n.sub}</p>
                  <p className={`mt-0.5 text-[13px] ${n.hot ? "text-fg" : "text-fg-2"}`}>{n.label}</p>
                </div>
              </div>
            ))}
            {/* today */}
            <motion.div className="absolute inset-y-0" style={{ left }}>
              <div className={`absolute inset-y-4 w-px ${late ? "bg-sindoor" : "bg-brass"}`} />
              <div className={`absolute -top-3 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-[11px] ${late ? "bg-sindoor text-white" : "bg-brass text-[#24190a]"}`}>
                Today · {label}
              </div>
            </motion.div>
          </div>

          <div className="mt-6 flex min-h-[120px] flex-wrap items-center gap-8">
            <div className="font-mono text-[13px] text-fg-2">
              {late ? (
                <span className="text-sindoor">{Math.abs(left2)} {Math.abs(left2) === 1 ? "day" : "days"} past the last date</span>
              ) : (
                <span>
                  <span className="text-fg">{left2}</span> days left to file
                </span>
              )}
            </div>
            <AnimatePresence>
              {late && (
                <motion.div
                  key="stamp"
                  initial={{ opacity: 0, scale: 2.4, rotate: -16 }}
                  animate={{ opacity: 1, scale: 1, rotate: -6, x: [0, -4, 3, 0] }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ default: { type: "spring", stiffness: 500, damping: 17 }, x: { duration: 0.4, ease: "easeOut" } }}
                  className="stamp"
                >
                  <span className="text-[30px] font-bold leading-none tracking-wider">Late</span>
                  <span className="mt-1 text-[11px] tracking-[0.24em]">4 days · S.142(1)(b)</span>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {late && (
                <motion.div
                  key="remedy"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: 0.35 } }}
                  exit={{ opacity: 0 }}
                  className="max-w-[420px] rounded-2xl border border-white/10 bg-[#141317]/90 p-4 text-[13.5px] leading-relaxed text-fg-2"
                >
                  <span className="text-fg">Munshi:</span> “Sir, filing ki aakhri tareekh 3 December thi. Aaj 4 din late hai. Deri ka kaaran
                  bataiye.” → drafts the <span className="text-brass-2">delay condonation application</span>.
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
