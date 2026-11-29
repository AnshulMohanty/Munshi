"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { Volume2 } from "lucide-react";
import { LANGUAGES } from "@/lib/i18n/languages";

const RING = LANGUAGES.filter((l) => l.code !== "en-IN");

/** Speak a sample with the browser's own voice when it has one for the language. */
function speakSample(text: string, lang: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const voices = window.speechSynthesis.getVoices();
  const base = lang.split("-")[0];
  const v = voices.find((x) => x.lang.replace("_", "-").toLowerCase() === lang.toLowerCase()) ?? voices.find((x) => x.lang.toLowerCase().startsWith(base));
  if (!v) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v;
  u.lang = v.lang;
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
  return true;
}

export function Languages() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const spin = useTransform(scrollYProgress, [0, 1], [60, -260]);
  const [active, setActive] = useState(0);
  const [noVoice, setNoVoice] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setActive((a) => (a + 1) % RING.length), 2600);
    return () => clearInterval(t);
  }, []);

  const cur = RING[active];
  const radius = 520;

  return (
    <section ref={ref} className="relative overflow-hidden py-32 sm:py-44" aria-label="Languages">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_500px_at_50%_55%,rgb(214_173_98/0.09),transparent_70%)]" />
      <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mx-auto mb-8 max-w-[520px]">
          <b>§ 05</b> <span>For the client</span>
        </p>
        <h2 className="display-lg mx-auto max-w-[900px] text-balance text-center text-fg">
          One hearing. <span className="serif-i text-brass">22 languages</span>, each in its own script.
        </h2>
      </div>

      {/* the ring */}
      <div className="relative mx-auto mt-4 h-[300px] w-full max-w-[1100px] [perspective:1600px] [mask-image:linear-gradient(90deg,transparent,black_18%,black_82%,transparent)] sm:h-[340px]">
        <motion.div className="absolute left-1/2 top-[46%] [transform-style:preserve-3d]" style={{ rotateX: -8, rotateY: spin }}>
          {RING.map((l, i) => {
            const a = (i / RING.length) * 360;
            return (
              <button
                key={l.code}
                onClick={() => setActive(i)}
                className={`lang-tile absolute -ml-[64px] -mt-[52px] flex h-[104px] w-[128px] flex-col items-center justify-center rounded-2xl border text-center transition-colors duration-500 ${
                  i === active ? "border-brass/70 bg-brass/15" : "border-white/10 bg-[#141317]/80"
                }`}
                style={{ transform: `rotateY(${a}deg) translateZ(${radius}px)` }}
              >
                <span className="text-[30px] leading-[1.3] text-fg" style={{ fontFamily: l.fontVar }} dir={l.dir}>
                  {l.native}
                </span>
                <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">{l.name}</span>
              </button>
            );
          })}
        </motion.div>

      </div>

      {/* the message */}
      <div className="relative mx-auto -mt-6 w-[min(560px,90vw)]">
        <div>
          <div className="min-h-[220px] rounded-3xl border border-white/10 bg-[#121115] p-6 text-center shadow-2xl">
            <AnimatePresence mode="wait">
              <motion.div key={cur.code} initial={{ opacity: 0, y: 10, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -10, filter: "blur(6px)" }} transition={{ duration: 0.45 }}>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brass">
                  {cur.name} · {cur.script} · {cur.speakers} speakers
                </p>
                <p className="mt-3 text-[20px] leading-[1.6] text-fg" style={{ fontFamily: cur.fontVar }} dir={cur.dir}>
                  {cur.sample}
                </p>
                <p className="mt-3 text-[12.5px] text-fg-3">
                  {cur.tts ? "Voice note with Sarvam Bulbul" : "Text message"}
                  {cur.offline ? " · works offline" : " · translated with the AI key"}
                </p>
              </motion.div>
            </AnimatePresence>
            <button
              onClick={() => setNoVoice(!speakSample(cur.sample, cur.webSpeech ?? cur.intl))}
              className="btn-ghost mx-auto mt-4 inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px]"
            >
              <Volume2 className="size-4" /> Listen
            </button>
            {noVoice && <p className="mt-2 text-[11.5px] text-fg-3">This browser has no voice for {cur.name}. With a Sarvam key, Munshi speaks it.</p>}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-[1100px] gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.07] px-0 sm:grid-cols-3">
        {[
          ["13", "languages with a hand-written offline message", "no key needed"],
          ["11", "languages with a natural voice note", "Sarvam Bulbul"],
          ["22 + English", "languages Munshi can listen to and write", "Sarvam Saaras · Claude"],
        ].map(([n, t, s]) => (
          <div key={t} className="bg-desk p-6">
            <p className="display-md text-fg">{n}</p>
            <p className="mt-2 text-[14px] text-fg-2">{t}</p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-3">{s}</p>
          </div>
        ))}
      </div>
      <p className="mt-8 text-center">
        <Link href="/languages" className="text-[14px] text-brass hover:text-brass-2">
          See every language and what works without a key →
        </Link>
      </p>
    </section>
  );
}
