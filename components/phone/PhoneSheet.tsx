"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCheck, ChevronLeft, Pause, Phone, Play, Video, X } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { hasBrowserVoice, speak, stopSpeaking } from "@/lib/voice/speak";
import { LANG_LABEL } from "@/lib/types";
import { cx } from "../ui/bits";

const BARS = Array.from({ length: 34 }, (_, i) => 0.22 + Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.6)) * 0.78);

export function PhoneSheet() {
  const phone = useMunshi((s) => s.phone);
  const closePhone = useMunshi((s) => s.closePhone);
  const markPlayed = useMunshi((s) => s.markPlayed);
  const tts = useMunshi((s) => s.integrations.tts);
  const c = useMunshi((s) => s.cases.find((x) => x.id === phone.caseId));
  const note = c?.notes.find((n) => n.id === phone.noteId);

  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [noVoice, setNoVoice] = useState(false);
  const sim = useRef<ReturnType<typeof setInterval> | null>(null);

  const seconds = note ? Math.max(6, Math.round(note.text.split(/\s+/).length * 0.42)) : 0;

  const play = async () => {
    if (!note || !c) return;
    if (playing) {
      stopSpeaking();
      if (sim.current) clearInterval(sim.current);
      setPlaying(false);
      return;
    }
    setPlaying(true);
    setProgress(0);
    const canSpeak = tts || (await hasBrowserVoice(note.lang));
    setNoVoice(!canSpeak);
    const finish = () => {
      if (sim.current) clearInterval(sim.current);
      setPlaying(false);
      setProgress(1);
      markPlayed(c.id, note.id);
    };
    if (!canSpeak) {
      // no voice for this script on this device: still show the note playing at speech pace
      const start = Date.now();
      sim.current = setInterval(() => {
        const p = (Date.now() - start) / (seconds * 1000);
        setProgress(Math.min(1, p));
        if (p >= 1) finish();
      }, 60);
      return;
    }
    await speak(note.text, { lang: note.lang, server: tts, onProgress: setProgress, onEnd: finish });
  };

  // autoplay when Munshi sends a note
  useEffect(() => {
    if (!phone.open || !phone.autoplay) return;
    const t = setTimeout(() => void play(), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone.autoplay, phone.open]);

  useEffect(() => () => {
    if (sim.current) clearInterval(sim.current);
  }, []);

  const close = () => {
    stopSpeaking();
    if (sim.current) clearInterval(sim.current);
    setPlaying(false);
    closePhone();
  };

  const played = note?.status === "played";
  const live = note?.channel === "whatsapp";
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <AnimatePresence>
      {phone.open && c && note && (
        <motion.div
          className="no-print fixed inset-0 z-40 flex items-center justify-end bg-black/40 p-6 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            initial={{ x: 80, opacity: 0, rotate: 2 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            exit={{ x: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="mr-[4vw] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between px-1 text-[12px] text-fg-2">
              <span>
                {c.clientName}&apos;s phone · {LANG_LABEL[note.lang]}
              </span>
              <button onClick={close} className="grid size-7 place-items-center rounded-full border border-line-2 hover:text-fg" aria-label="Close">
                <X className="size-3.5" />
              </button>
            </div>

            {/* device */}
            <div className="relative h-[620px] w-[300px] rounded-[48px] bg-[#0d0d0f] p-[10px] shadow-[0_0_0_1.5px_#2a2a30,0_0_0_7px_#141417,0_40px_80px_-20px_rgb(0_0_0/0.9)]">
              <div className="absolute left-1/2 top-[18px] z-10 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
              <div className="relative flex h-full flex-col overflow-hidden rounded-[38px] bg-[#0b141a]">
                <div className="flex items-center justify-between px-7 pb-1 pt-4 text-[11.5px] font-semibold text-white/90">
                  <span>10:41</span>
                  <span className="font-mono text-[10px]">5G ▮▮▮</span>
                </div>
                <div className="flex items-center gap-2.5 bg-[#1f2c34] px-3 py-2.5 text-white">
                  <ChevronLeft className="size-5 text-white/70" />
                  <span className="grid size-8 place-items-center rounded-full bg-brass text-[11px] font-bold text-[#24190a]">AM</span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="truncate text-[13.5px] font-semibold">Adv. Anjali Mishra</div>
                    <div className="text-[10.5px] text-white/60">{playing ? "recording audio…" : "online"}</div>
                  </div>
                  <Video className="size-4 text-white/70" />
                  <Phone className="size-4 text-white/70" />
                </div>

                <div
                  className="flex flex-1 flex-col justify-end gap-2 px-3 pb-4"
                  style={{
                    backgroundImage:
                      "radial-gradient(rgb(255 255 255 / .035) 1px, transparent 1px), radial-gradient(rgb(255 255 255 / .02) 1px, transparent 1px)",
                    backgroundSize: "22px 22px, 13px 13px",
                    backgroundPosition: "0 0, 7px 9px",
                  }}
                >
                  <div className="mx-auto mb-1 rounded-md bg-[#1f2c34] px-2 py-0.5 text-[10px] text-white/60">TODAY</div>

                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.25 }}
                    className="max-w-[86%] rounded-lg rounded-tl-none bg-[#202c33] px-2.5 py-1.5 text-[12.5px] leading-relaxed text-white/90"
                  >
                    {note.text}
                    <div className="mt-0.5 text-right text-[9.5px] text-white/45">10:40</div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.55 }}
                    className="w-[86%] rounded-lg rounded-tl-none bg-[#202c33] px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-brass text-[10px] font-bold text-[#24190a]">
                        AM
                        <span className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-[#202c33]">
                          <span className="size-2.5 rounded-full bg-[#53bdeb]" />
                        </span>
                      </span>
                      <button onClick={() => void play()} className="text-white/80" aria-label={playing ? "Pause" : "Play"}>
                        {playing ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}
                      </button>
                      <div className="flex h-7 flex-1 items-center gap-[2px]">
                        {BARS.map((h, i) => (
                          <span
                            key={i}
                            className={cx("w-[2.5px] flex-1 rounded-full transition-colors duration-150", i / BARS.length <= progress && progress > 0 ? "bg-[#53bdeb]" : "bg-white/30")}
                            style={{ height: `${h * 100}%` }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="mt-1 flex items-center justify-between pl-[46px] text-[9.5px] text-white/45">
                      <span className="tnum">{mm(playing ? Math.round(progress * seconds) : seconds)}</span>
                      <span className="flex items-center gap-1">
                        10:40 <CheckCheck className={cx("size-3.5", played ? "text-[#53bdeb]" : "text-white/45")} />
                      </span>
                    </div>
                  </motion.div>
                </div>

                <div className="flex items-center gap-2 bg-[#0b141a] px-3 pb-5 pt-1">
                  <div className="h-9 flex-1 rounded-full bg-[#1f2c34] px-4 text-[12px] leading-9 text-white/40">Message</div>
                  <span className="grid size-9 place-items-center rounded-full bg-[#00a884] text-white">
                    <svg viewBox="0 0 24 24" className="size-4 fill-current"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" /></svg>
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 max-w-[300px] text-center text-[11.5px] leading-relaxed text-fg-3">
              {live ? "Sent on WhatsApp." : "Preview. Add WhatsApp keys to send for real."}
              {noVoice && " No voice for this language on this device; add a Sarvam key for natural speech."}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
