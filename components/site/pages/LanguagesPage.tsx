"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Motif } from "../Motif";
import { Check, Minus, Volume2 } from "lucide-react";
import { LANGUAGES } from "@/lib/i18n/languages";

const ease = [0.16, 1, 0.3, 1] as const;

function speak(text: string, lang: string): boolean {
  if (!("speechSynthesis" in window)) return false;
  const base = lang.split("-")[0];
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase() === lang.toLowerCase()) ?? speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(base));
  if (!v) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v;
  u.lang = v.lang;
  speechSynthesis.speak(u);
  return true;
}

const Yes = () => <Check className="size-4 text-jade" />;
const No = () => <Minus className="size-4 text-fg-3" />;

export function LanguagesPage() {
  const [missing, setMissing] = useState<string | null>(null);
  return (
    <div className="pb-24">
      <section className="relative overflow-hidden pb-14 pt-40 sm:pt-48">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_500px_at_70%_0%,rgb(214_173_98/0.1),transparent_70%)]" />
        <Motif font="var(--font-deva-display)" size="clamp(150px, 19vw, 300px)">अ অ அ</Motif>
        <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
          <p className="ledger mb-8 max-w-[420px]">
            <b>Languages</b> <span>For the client</span>
          </p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease }} className="display-xl max-w-[1100px] text-balance text-fg">
            The advocate speaks Hindi. <span className="serif-i text-brass">The client hears their own.</span>
          </motion.h1>
          <p className="lede mt-8 max-w-[700px]">
            Lucknow&apos;s courts hear traders from Kolkata, drivers from Odisha, workers from Kerala. After every hearing Munshi tells each client what
            happened — in the 22 languages of the Eighth Schedule, each in its own script. Here is exactly what works with and without keys.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-3">
          <span>Offline message = hand-written template, no key</span>
          <span>Voice = Sarvam Bulbul</span>
          <span>Listen = Sarvam Saaras speech-to-text</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LANGUAGES.map((l, i) => (
            <motion.article
              key={l.code}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-5%" }}
              transition={{ duration: 0.6, ease, delay: (i % 3) * 0.05 }}
              className="slab flex flex-col rounded-2xl p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[34px] leading-[1.25] text-fg" style={{ fontFamily: l.fontVar }} dir={l.dir}>
                    {l.native}
                  </p>
                  <p className="mt-1 text-[13px] text-fg-2">
                    {l.name} · <span className="text-fg-3">{l.script}</span>
                  </p>
                </div>
                <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10.5px] text-fg-3">{l.speakers}</span>
              </div>
              <p className="mt-4 flex-1 text-[15px] leading-[1.7] text-fg-2" style={{ fontFamily: l.fontVar }} dir={l.dir}>
                {l.sample}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3 text-[11.5px] text-fg-3">
                <span className="flex items-center gap-1.5">{l.offline ? <Yes /> : <No />} Offline</span>
                <span className="flex items-center gap-1.5">{l.tts ? <Yes /> : <No />} Voice</span>
                <span className="flex items-center gap-1.5">{l.stt ? <Yes /> : <No />} Listen</span>
              </div>
              <button
                onClick={() => setMissing(speak(l.sample, l.webSpeech ?? l.intl) ? null : l.code)}
                className="mt-3 inline-flex items-center gap-1.5 self-start text-[12.5px] text-brass hover:text-brass-2"
              >
                <Volume2 className="size-3.5" /> Listen in this browser
              </button>
              {missing === l.code && <p className="mt-1 text-[11.5px] text-fg-3">No {l.name} voice in this browser — Munshi uses Sarvam where it can.</p>}
            </motion.article>
          ))}
        </div>
        <p className="mt-8 max-w-[760px] text-[13px] leading-relaxed text-fg-3">
          Templates were written for this prototype and should be reviewed by native speakers before real use. Court documents are drafted in Hindi and
          English; regional-language court drafts need local legal terms checked by local advocates, so Munshi does not claim them as ready to file.
        </p>
      </section>
    </div>
  );
}
