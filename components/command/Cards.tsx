"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, ArrowRight, Ban, Pause, Play } from "lucide-react";
import { useMunshi, type FeedCard, type FeedItem } from "@/lib/store";
import { LANG_LABEL } from "@/lib/types";
import { speak, stopSpeaking } from "@/lib/voice/speak";
import { cx } from "../ui/bits";

interface Props {
  card: FeedCard;
  item: FeedItem;
  onImport: () => void;
  onSay: (text: string) => void;
}

export function FeedCardView({ card, item, onImport, onSay }: Props) {
  const pending = useMunshi((s) => s.pending);
  const live = !item.resolved && pending?.feedId === item.id;

  switch (card.type) {
    case "readback":
      return (
        <div className="mt-2.5">
          {card.warn && (
            <div className="mb-2 flex items-start gap-2 rounded-lg border border-saffron/30 bg-saffron/10 px-2.5 py-2 text-[12px] text-saffron">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {card.warn}
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {card.items.map((it, i) => (
              <motion.div
                key={it.field}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.06 }}
                className="rounded-xl border border-line-2 bg-black/20 px-3 py-2.5"
              >
                <div className="eyebrow">{it.label}</div>
                <div className="mt-1 flex items-baseline gap-2">
                  {it.previous && (
                    <>
                      <span className="tnum font-mono text-[12px] text-fg-3 line-through decoration-sindoor/80">{it.previous}</span>
                      <ArrowRight className="size-3 self-center text-fg-3" />
                    </>
                  )}
                  <span className="tnum font-display text-[22px] leading-none text-fg">{it.display}</span>
                </div>
                {it.sub && <div className="mt-1 truncate font-deva-sans text-[11.5px] text-fg-3">{it.sub}</div>}
              </motion.div>
            ))}
          </div>
          {live && <YesNo onSay={onSay} yes="Haan, sahi hai" no="Nahi" />}
        </div>
      );

    case "examples":
      return (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {card.items.map((e) => (
            <button
              key={e}
              onClick={() => onSay(e)}
              className="rounded-full border border-line-2 px-2.5 py-1 text-[12px] text-fg-2 transition hover:border-brass/50 hover:text-fg"
            >
              “{e}”
            </button>
          ))}
        </div>
      );

    case "choices":
      return (
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {card.options.map((o) => (
            <button
              key={o.id}
              disabled={!live}
              onClick={() => onSay(o.label.split(" ")[0])}
              className="rounded-xl border border-line-2 bg-black/20 px-3 py-2.5 text-left transition hover:border-brass/50 disabled:opacity-50"
            >
              <div className="text-[13.5px] font-medium text-fg">{o.label}</div>
              <div className="text-[11.5px] text-fg-3">{o.sub}</div>
            </button>
          ))}
        </div>
      );

    case "note":
      return <NoteCard caseId={card.caseId} noteId={card.noteId} live={live} onSay={onSay} />;

    case "law":
      return (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-line-2 bg-black/20 px-3 py-2.5 text-[12.5px]">
          <span className="font-mono text-fg-3 line-through">{card.from}</span>
          <ArrowRight className="size-3.5 text-fg-3" />
          <span className="font-mono text-fg">{card.to}</span>
          <span className="text-fg-3">· {card.topic}</span>
          {card.blocked && (
            <span className="ml-auto flex items-center gap-1 rounded-full bg-sindoor/15 px-2 py-0.5 text-[11px] text-sindoor">
              <Ban className="size-3" /> Not added
            </span>
          )}
        </div>
      );

    case "action":
      return (
        !item.resolved ? (
          <button
            onClick={onImport}
            className="mt-2.5 inline-flex items-center gap-2 rounded-lg bg-brass px-3 py-1.5 text-[12.5px] font-medium text-[#24190a] transition hover:bg-brass-2"
          >
            {card.label} <ArrowRight className="size-3.5" />
          </button>
        ) : null
      );
  }
}

function YesNo({ onSay, yes, no }: { onSay: (t: string) => void; yes: string; no: string }) {
  return (
    <div className="mt-2.5 flex items-center gap-2">
      <button
        onClick={() => onSay("Haan")}
        className="rounded-lg bg-jade/90 px-3 py-1.5 text-[12.5px] font-medium text-[#062a1a] transition hover:bg-jade"
      >
        {yes}
      </button>
      <button
        onClick={() => onSay("Nahi")}
        className="rounded-lg border border-line-2 px-3 py-1.5 text-[12.5px] text-fg-2 transition hover:text-fg"
      >
        {no}
      </button>
      <span className="ml-1 text-[11px] text-fg-3">or just say it</span>
    </div>
  );
}

function NoteCard({ caseId, noteId, live, onSay }: { caseId: string; noteId: string; live: boolean; onSay: (t: string) => void }) {
  const note = useMunshi((s) => s.cases.find((c) => c.id === caseId)?.notes.find((n) => n.id === noteId));
  const tts = useMunshi((s) => s.integrations.tts);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  if (!note) return null;

  const toggle = () => {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    setProgress(0);
    void speak(note.text, {
      lang: note.lang,
      server: tts,
      onProgress: setProgress,
      onEnd: () => {
        setPlaying(false);
        setProgress(1);
      },
    });
  };

  return (
    <div className="mt-2.5 rounded-xl border border-line-2 bg-black/20 p-3">
      <div className="flex items-center gap-3">
        <button
          onClick={toggle}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-jade/90 text-[#062a1a] transition hover:bg-jade"
          aria-label={playing ? "Pause" : "Play voice note"}
        >
          {playing ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
        </button>
        <div className="flex h-7 flex-1 items-center gap-[2px]">
          {Array.from({ length: 36 }, (_, i) => {
            const h = 0.25 + Math.abs(Math.sin(i * 2.1) * Math.cos(i * 0.7)) * 0.75;
            return (
              <span
                key={i}
                className={cx("w-[3px] flex-1 rounded-full transition-colors", i / 36 < progress ? "bg-jade" : "bg-white/20")}
                style={{ height: `${h * 100}%` }}
              />
            );
          })}
        </div>
        <span className="rounded-full border border-line-2 px-2 py-0.5 text-[10.5px] text-fg-3">{LANG_LABEL[note.lang]}</span>
      </div>
      <p className="mt-2.5 text-[12.5px] leading-relaxed text-fg-2">{note.text}</p>
      {live && <YesNo onSay={onSay} yes="Haan, bhej do" no="Abhi nahi" />}
    </div>
  );
}
