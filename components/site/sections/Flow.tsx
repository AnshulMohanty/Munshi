"use client";
import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";

const ease = [0.16, 1, 0.3, 1] as const;

/* ---------------------------------------------------------------- artifacts */

function Notetaker() {
  const lines: [string, string, string | null][] = [
    ["00:09", "Suresh Verma ne mujhse saadhe teen lakh udhaar liye the.", "₹3,50,000"],
    ["00:21", "Cheque number 004517, das September ki date ka.", "Cheque 004517"],
    ["00:47", "Paanch October ko bounce ho gaya, funds insufficient.", "Memo 05.10.2026"],
    ["01:05", "Notice aapke office se gaya tha… shayad 12 ko.", "Notice 12 Oct ?"],
  ];
  return (
    <div className="w-full max-w-[460px] rounded-2xl border border-white/10 bg-[#141317] p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[12px] text-fg-2">
          <span className="size-2 animate-pulse rounded-full bg-sindoor" /> Wispr Notetaker · in person
        </span>
        <span className="font-mono text-[11px] text-fg-3">01:41</span>
      </div>
      <div className="space-y-2.5">
        {lines.map(([at, t, fact], i) => (
          <motion.div
            key={at}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.6 }}
            transition={{ duration: 0.6, ease, delay: 0.15 * i }}
            className="flex gap-3 text-[13px] leading-relaxed"
          >
            <span className="mt-0.5 font-mono text-[11px] text-fg-3">{at}</span>
            <div className="min-w-0 flex-1">
              <p className="text-fg-2">{t}</p>
              {fact && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: false, amount: 0.6 }}
                  transition={{ duration: 0.5, ease, delay: 0.5 + 0.15 * i }}
                  className={`mt-1.5 inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                    fact.includes("?") ? "border-saffron/50 bg-saffron/10 text-saffron" : "border-brass/40 bg-brass/10 text-brass-2"
                  }`}
                >
                  {fact}
                </motion.span>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function FlowBubble() {
  return (
    <div className="w-full max-w-[480px]">
      <div className="mx-auto mb-5 flex w-fit items-center gap-3 rounded-full border border-white/10 bg-black/80 px-4 py-2.5 shadow-2xl">
        <span className="bars flex h-4 items-center text-brass">
          <span /><span /><span /><span /><span />
        </span>
        <span className="text-[12px] text-fg-2">Wispr Flow · Hindi</span>
        <kbd className="rounded border border-white/15 px-1.5 font-mono text-[10px] text-fg-3">fn</kbd>
      </div>
      <div className="rounded-[22px] border border-brass/40 bg-[#16161a] p-4 shadow-[0_0_40px_-8px_rgb(214_173_98/0.45)]">
        <p className="text-[15px] leading-7 text-fg">
          Iska 138 ka complaint bana do, Lucknow CJM court, notice{" "}
          <span className="relative text-fg-3">
            12 October
            <motion.span
              className="absolute left-0 top-1/2 h-[2px] w-full origin-left bg-sindoor"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ amount: 0.7 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            />
          </span>
          … nahi, <span className="rounded bg-brass/20 px-1 text-brass-2">14 October</span> ko bheja tha, serve 18 ko hua.
        </p>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ amount: 0.6 }}
        transition={{ duration: 0.6, ease, delay: 1 }}
        className="mt-4 rounded-2xl border border-white/10 bg-[#141317] p-4 text-[13px]"
      >
        <p className="text-fg-2">Complaint ready. Confirm once:</p>
        <div className="mt-2 flex flex-wrap gap-2 font-mono text-[12px]">
          <span className="rounded-md border border-white/10 px-2 py-1 text-fg">
            Notice sent <span className="text-fg-3 line-through">12 Oct</span> → 14 Oct
          </span>
          <span className="rounded-md border border-white/10 px-2 py-1 text-fg">Served 18 Oct</span>
        </div>
        <p className="mt-3 text-fg-3">
          “<span className="text-fg">Haan</span>” · <span className="text-fg">“Nahi”</span>
        </p>
      </motion.div>
    </div>
  );
}

function Guard() {
  return (
    <div className="relative w-full max-w-[480px] rounded-2xl border border-white/10 bg-[#141317] p-5">
      <p className="eyebrow mb-4">Deadline Guardian</p>
      <div className="space-y-2.5 font-mono text-[12.5px]">
        {[
          ["Served", "18.10.2026"],
          ["15 days to pay end", "02.11.2026"],
          ["Cause of action", "03.11.2026"],
          ["Last date to file", "03.12.2026"],
          ["Today", "07.12.2026"],
        ].map(([k, v], i) => (
          <div key={k} className={`flex justify-between border-b border-white/[0.06] pb-2 ${i === 3 ? "text-sindoor" : "text-fg-2"}`}>
            <span>{k}</span>
            <span className="text-fg">{v}</span>
          </div>
        ))}
      </div>
      <div className="absolute -top-7 right-2 sm:-right-5">
        <motion.div
          initial={{ opacity: 0, scale: 2.2, rotate: -14 }}
          whileInView={{ opacity: 1, scale: 1, rotate: -8 }}
          viewport={{ amount: 0.6 }}
          transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.5 }}
          className="stamp bg-[#141317]"
        >
          <span className="text-[22px] font-bold leading-none tracking-wider">Late</span>
          <span className="mt-1 text-[10px] tracking-[0.2em]">4 days</span>
        </motion.div>
      </div>
      <p className="mt-4 text-[13px] text-fg-2">
        Munshi asks why, and drafts the delay-condonation application under S.142(1)(b) proviso.
      </p>
    </div>
  );
}

function Phone() {
  return (
    <div className="relative mx-auto w-[260px] rounded-[38px] border border-white/15 bg-[#0e0f10] p-2.5 shadow-2xl">
      <div className="overflow-hidden rounded-[30px] bg-[#0b141a]">
        <div className="flex items-center gap-2 bg-[#1f2c33] px-3 py-2.5">
          <div className="grid size-8 place-items-center rounded-full bg-brass/30 text-[12px] text-brass-2">अ</div>
          <div>
            <p className="text-[12px] text-white">Adv. Anjali Mishra</p>
            <p className="text-[10px] text-white/50">online</p>
          </div>
        </div>
        <div className="space-y-2 bg-[radial-gradient(circle_at_30%_20%,#13232b,#0b141a)] p-3" style={{ minHeight: 300 }}>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ amount: 0.6 }}
            transition={{ duration: 0.5, ease, delay: 0.2 }}
            className="max-w-[92%] rounded-lg rounded-tl-none bg-[#202c33] p-2.5 text-[12px] leading-relaxed text-white/90"
          >
            নমস্কার রাকেশবাবু। আজ আপনার চেক বাউন্স মামলার শুনানি হয়েছে। পরের তারিখ ১৪ জানুয়ারি ২০২৭…
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ amount: 0.6 }}
            transition={{ duration: 0.5, ease, delay: 0.6 }}
            className="flex w-[88%] items-center gap-2 rounded-lg rounded-tl-none bg-[#202c33] p-2.5"
          >
            <span className="grid size-7 place-items-center rounded-full bg-[#00a884] text-[10px] text-black">▶</span>
            <span className="flex h-6 flex-1 items-center gap-[2px]">
              {Array.from({ length: 26 }, (_, i) => (
                <motion.span
                  key={i}
                  className="w-[3px] rounded-full bg-white/50"
                  initial={{ height: 3 }}
                  whileInView={{ height: 4 + Math.abs(Math.sin(i * 1.7)) * 16 }}
                  viewport={{ amount: 0.6 }}
                  transition={{ delay: 0.8 + i * 0.02 }}
                />
              ))}
            </span>
            <span className="text-[10px] text-white/50">0:09</span>
          </motion.div>
          <p className="pt-1 text-right text-[10px] text-[#53bdeb]">✓✓ played</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ section */

const STEPS = [
  {
    n: "01",
    tag: "Listen",
    title: "The client meeting becomes the case file.",
    body: "Recorded on Wispr Notetaker, pulled in over Wispr's MCP. Every fact keeps the line it came from; an unsure date is marked, never trusted.",
    art: <Notetaker />,
  },
  {
    n: "02",
    tag: "Speak",
    title: "Dictate like you would to your munshi.",
    body: "Hold fn, speak with Wispr Flow in Hindi, Hinglish or English. Self-corrections are kept, dates and amounts are read back before they're saved.",
    art: <FlowBubble />,
  },
  {
    n: "03",
    tag: "Guard",
    title: "The law runs in code, not in a model.",
    body: "Cheque validity, the 30-day notice, the 15-day window, the one-month limitation, Sundays and holidays — computed, tested, explained.",
    art: <Guard />,
  },
  {
    n: "04",
    tag: "Inform",
    title: "The client hears it in their own language.",
    body: "After every hearing, a WhatsApp text and voice note — Hindi, Bengali, Tamil, Urdu and more. No more ‘vakeel sahab, kya hua?’ calls.",
    art: <Phone />,
  },
];

function Panel({ s, i, progress }: { s: (typeof STEPS)[number]; i: number; progress: MotionValue<number> }) {
  // offsets must stay inside [0, 1] and increase, or the scroll-linked animation is rejected
  const a = Math.max(0, i / 4 - 0.12);
  const b = Math.max(a + 0.001, i / 4);
  const c = Math.min(Math.max(b + 0.001, (i + 1) / 4), 0.998);
  const d = Math.min(1, Math.max(c + 0.001, (i + 1) / 4 + 0.1));
  const o = useTransform(progress, [a, b, c, d], [i === 0 ? 1 : 0.35, 1, 1, i === STEPS.length - 1 ? 1 : 0.35]);
  return (
    <motion.div style={{ opacity: o }} className="grid h-full w-screen shrink-0 items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:px-[max(32px,calc((100vw-1320px)/2+32px))]">
      <div className="max-w-[560px]">
        <p className="mb-6 flex items-center gap-4 font-mono text-[12px] uppercase tracking-[0.18em] text-fg-3">
          <span className="text-sindoor">{s.n}</span>
          <span className="h-px w-10 bg-white/20" />
          {s.tag}
        </p>
        <h3 className="display-lg text-balance text-fg">{s.title}</h3>
        <p className="lede mt-6 max-w-[480px]">{s.body}</p>
      </div>
      <div className="flex justify-center lg:justify-end">{s.art}</div>
    </motion.div>
  );
}

export function Flow() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // each step holds still for a while, then the track glides to the next
  const x = useTransform(scrollYProgress, [0, 0.16, 0.3, 0.44, 0.58, 0.72, 0.86, 1], ["0vw", "0vw", "-100vw", "-100vw", "-200vw", "-200vw", "-300vw", "-300vw"]);
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <>
      {/* desktop: a pinned horizontal walk through the four steps */}
      <section ref={ref} id="how" className="relative hidden h-[420vh] lg:block" aria-label="How it works">
        <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
          <div className="mx-auto w-full max-w-[1320px] px-8 pt-28">
            <p className="ledger max-w-[520px]">
              <b>§ 03</b> <span>How it works · four steps, one voice</span>
            </p>
          </div>
          <motion.div style={{ x }} className="flex flex-1">
            {STEPS.map((s, i) => (
              <Panel key={s.n} s={s} i={i} progress={scrollYProgress} />
            ))}
          </motion.div>
          <div className="mx-auto mb-10 flex w-full max-w-[1320px] items-center gap-4 px-8">
            {STEPS.map((s) => (
              <span key={s.n} className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-3">
                {s.n} {s.tag}
              </span>
            ))}
            <div className="relative ml-4 h-px flex-1 bg-white/10">
              <motion.div style={{ scaleX: bar }} className="absolute inset-0 origin-left bg-brass/70" />
            </div>
          </div>
        </div>
      </section>

      {/* mobile: the same steps, stacked */}
      <section className="space-y-24 overflow-hidden px-5 py-24 lg:hidden" aria-label="How it works">
        <p className="ledger">
          <b>§ 03</b> <span>How it works</span>
        </p>
        {STEPS.map((s) => (
          <div key={s.n}>
            <p className="mb-4 font-mono text-[12px] uppercase tracking-[0.18em] text-fg-3">
              <span className="text-sindoor">{s.n}</span> · {s.tag}
            </p>
            <h3 className="display-md text-fg">{s.title}</h3>
            <p className="lede mt-4">{s.body}</p>
            <div className="mt-8 flex justify-center [&>*]:min-w-0 [&>*]:max-w-full">{s.art}</div>
          </div>
        ))}
      </section>
    </>
  );
}

