"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileUp, X } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { useUi } from "@/lib/client/ui";
import { localCaseFromLines } from "@/lib/client/meetings";
import { parseTranscript } from "@/lib/intake/parse-transcript";
import { LANG_LABEL, type LangCode } from "@/lib/types";

/** Paste or upload a meeting transcript. It lands in Cases → "Waiting to become cases". */
export function TranscriptModal() {
  const open = useUi((s) => s.transcript);
  const setOpen = useUi((s) => s.setTranscript);
  const mode = useMunshi((s) => s.mode);
  const asOf = useMunshi((s) => s.asOf);
  const addCase = useMunshi((s) => s.addCase);
  const nav = useMunshi((s) => s.nav);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [lang, setLang] = useState<LangCode>("hi-IN");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lines = text.trim().length > 30 ? parseTranscript(text).length : 0;

  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (mode === "local") {
        addCase(localCaseFromLines(title || "Uploaded meeting", parseTranscript(text), lang, asOf), false);
      } else {
        const r = await fetch("/api/meetings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, title: title || "Uploaded meeting", language: lang }),
        });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error === "too_short" ? "That transcript is too short." : "Could not read it.");
      }
      setText("");
      setTitle("");
      setOpen(false);
      nav?.("/app/cases?new=1");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-start justify-center px-3 pt-[10vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="tray relative w-full max-w-[640px] rounded-[28px] p-6"
            role="dialog"
            aria-label="Add a transcript"
          >
            <button onClick={() => setOpen(false)} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-fg-3 hover:bg-white/[0.06] hover:text-fg" aria-label="Close">
              <X className="size-4" />
            </button>
            <p className="eyebrow">New meeting</p>
            <h2 className="mt-1 font-display text-[30px] leading-none text-fg">Add a transcript</h2>
            <p className="mt-2 text-[13.5px] text-fg-3">Paste a Notetaker export, “Name: line” text, WebVTT, SRT or JSON. It waits in Cases until you make it a case.</p>
            <div className="mt-4 flex gap-2">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Client · what it's about"
                className="h-10 flex-1 rounded-xl border border-white/10 bg-black/25 px-3 text-[14px] text-fg outline-none placeholder:text-fg-3 focus:border-brass/50"
              />
              <select value={lang} onChange={(e) => setLang(e.target.value as LangCode)} className="h-10 rounded-xl border border-white/10 bg-black/40 px-2 text-[13px] text-fg-2 outline-none" aria-label="Client's language">
                {(Object.keys(LANG_LABEL) as LangCode[]).map((l) => (
                  <option key={l} value={l}>
                    {LANG_LABEL[l]}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              placeholder={"[00:04] Advocate: Haan ji, bataiye kya hua?\n[00:09] Client: Mohit Saxena ne mujhse dedh lakh udhaar liye the…"}
              className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-black/25 p-3 font-mono text-[12.5px] leading-relaxed text-fg outline-none placeholder:text-fg-3 focus:border-brass/50"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-[12.5px] text-fg-3">{err ? <span className="text-saffron">{err}</span> : lines ? `${lines} lines recognised` : ""}</span>
              <span className="flex gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".txt,.vtt,.srt,.json,.md,text/plain"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setText(await f.text());
                      if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
                    }
                  }}
                />
                <button onClick={() => fileRef.current?.click()} className="btn-ghost inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px]">
                  <FileUp className="size-4" /> Upload a file
                </button>
                <button onClick={save} disabled={!lines || busy} className="btn-brass inline-flex h-10 items-center rounded-full px-5 text-[13px] font-medium disabled:opacity-50">
                  {busy ? "Reading…" : "Add to Cases"}
                </button>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
