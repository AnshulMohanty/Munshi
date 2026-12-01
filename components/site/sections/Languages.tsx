"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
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
  const N = RING.length;
  const step = 360 / N;
  // the ring turns so the language being shown always sits at the front
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const active = ((turn % N) + N) % N;

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setTurn((x) => x + 1), 2800);
    return () => clearInterval(t);
  }, [paused]);

  const pick = (i: number) => {
    let d = (((i - active) % N) + N) % N;
    if (d > N / 2) d -= N;
    setTurn((x) => x + d);
    setNoVoice(false);
  };

  const cur = RING[active];
  const radius = 520;

  return (
    <section className="relative overflow-hidden py-28 sm:py-36" aria-label="Languages">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_500px_at_50%_45%,rgb(214_173_98/0.09),transparent_70%)]" />
      <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
        <p className="ledger mx-auto mb-7 max-w-[520px]">
          <b>§ 05</b> <span>For the client</span>
        </p>
        <h2 className="display-lg mx-auto max-w-[900px] text-balance text-center text-fg">
          One hearing. <span className="serif-i text-brass">22 languages</span>, each in its own script.
        </h2>
        <p className="mx-auto mt-5 max-w-[520px] text-center text-[15px] text-fg-2">
          After every hearing, the client hears what happened — in the language they speak at home.
        </p>
      </div>

      {/* the ring: the language on show turns to the front */}
      <div
        className="relative mx-auto mt-6 h-[190px] w-full max-w-[1100px] [mask-image:linear-gradient(90deg,transparent,black_16%,black_84%,transparent)] sm:mt-10 sm:h-[230px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="absolute inset-0 origin-center scale-[0.62] [perspective:1600px] sm:scale-100">
          <motion.div
            className="absolute left-1/2 top-[30%] [transform-style:preserve-3d]"
            style={{ rotateX: -6 }}
            animate={{ rotateY: -turn * step }}
            transition={{ type: "spring", stiffness: 55, damping: 17, mass: 1 }}
          >
            {RING.map((l, i) => {
              const a = i * step;
              const on = i === active;
              return (
                <button
                  key={l.code}
                  onClick={() => pick(i)}
                  className={`lang-tile absolute -ml-[64px] -mt-[52px] flex h-[104px] w-[128px] flex-col items-center justify-center rounded-2xl border text-center transition-[background-color,border-color,box-shadow] duration-500 ${
                    on ? "border-brass/70 bg-[#2a2216] shadow-[0_0_60px_-10px_rgb(214_173_98/0.55)]" : "border-white/10 bg-[#141317]/90 hover:border-white/25"
                  }`}
                  style={{ transform: `rotateY(${a}deg) translateZ(${radius}px)` }}
                  aria-label={l.name}
                  aria-pressed={on}
                >
                  <span className={`text-[30px] leading-[1.3] ${on ? "text-brass-2" : "text-fg"}`} style={{ fontFamily: l.fontVar }} dir={l.dir}>
                    {l.native}
                  </span>
                  <span className={`mt-1 font-mono text-[10px] uppercase tracking-[0.14em] ${on ? "text-brass" : "text-fg-3"}`}>{l.name}</span>
                </button>
              );
            })}
          </motion.div>
        </div>
      </div>

      {/* the message the client receives */}
      <div className="relative mx-auto mt-6 w-[min(600px,calc(100vw-32px))] sm:mt-8">
        <div className="relative rounded-3xl border border-white/10 bg-[#121115] px-6 pb-5 pt-6 text-center shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)]">
          <span className="absolute -top-[7px] left-1/2 size-3.5 -translate-x-1/2 rotate-45 border-l border-t border-white/10 bg-[#121115]" />
          <div className="grid [grid-template-areas:'s']">
            <AnimatePresence initial={false}>
              <motion.div
                key={cur.code}
                className="[grid-area:s]"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-brass">
                  {cur.name}
                  {cur.script !== cur.name ? ` · ${cur.script} script` : ""} · {cur.speakers} speakers
                </p>
                <p className="mt-3 text-[19px] leading-[1.65] text-fg sm:text-[20px]" style={{ fontFamily: cur.fontVar }} dir={cur.dir}>
                  {cur.sample}
                </p>
                <p className="mt-3 text-[12.5px] text-fg-3">
                  {cur.tts ? "Voice note with Sarvam Bulbul" : "Text message"}
                  {cur.offline ? " · works offline" : " · translated with the AI key"}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={() => setNoVoice(!speakSample(cur.sample, cur.webSpeech ?? cur.intl))}
              className="btn-ghost inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px]"
            >
              <Volume2 className="size-4" /> Listen
            </button>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">
              {String(active + 1).padStart(2, "0")} / {N}
            </span>
          </div>
          {noVoice && <p className="mt-2 text-[11.5px] text-fg-3">This browser has no voice for {cur.name}. With a Sarvam key, Munshi speaks it.</p>}
        </div>
      </div>

      <div className="mt-16 px-4 sm:px-8">
        <div className="mx-auto grid max-w-[1100px] gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-3">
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
      </div>
      <p className="mt-8 text-center">
        <Link href="/languages" className="text-[14px] text-brass hover:text-brass-2">
          See every language and what works without a key →
        </Link>
      </p>
    </section>
  );
}
