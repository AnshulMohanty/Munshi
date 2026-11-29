"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, ChevronDown, Mic, Sparkles } from "lucide-react";
import { useActiveCase, useMunshi, type FeedItem } from "@/lib/store";
import { suggestions } from "@/lib/commands/suggest";
import { limitationFor } from "@/lib/derive";
import { FeedCardView } from "./Cards";
import { Kbd, Seal, cx } from "../ui/bits";

const TONE: Record<string, string> = {
  info: "before:bg-brass",
  ok: "before:bg-jade",
  warn: "before:bg-saffron",
  alert: "before:bg-sindoor",
};

export function Dock() {
  const feed = useMunshi((s) => s.feed);
  const busy = useMunshi((s) => s.busy);
  const speaking = useMunshi((s) => s.speaking);
  const pending = useMunshi((s) => s.pending);
  const submit = useMunshi((s) => s.submit);
  const importMeeting = useMunshi((s) => s.importMeeting);
  const asOf = useMunshi((s) => s.asOf);
  const c = useActiveCase();

  const [text, setText] = useState("");
  const [open, setOpen] = useState(true);
  const [flow, setFlow] = useState(false);
  const [autoSend, setAutoSend] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const flowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const late = limitationFor(c, asOf).verdict.state === "late";
  const chips = suggestions({ c, pendingKind: pending?.kind ?? null, late });

  // keep the newest message in view
  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [feed.length, busy]);

  // "/" focuses the command bar from anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const send = (value: string, via: FeedItem["via"]) => {
    if (sendTimer.current) clearTimeout(sendTimer.current);
    setCountdown(0);
    if (!value.trim()) return;
    setText("");
    setOpen(true);
    void submit(value, via);
  };

  const onChange = (v: string) => {
    const grew = v.length - text.length;
    setText(v);
    // Wispr Flow types a whole phrase at once; a burst of characters means dictation.
    if (grew >= 6) {
      setFlow(true);
      if (flowTimer.current) clearTimeout(flowTimer.current);
      flowTimer.current = setTimeout(() => setFlow(false), 1400);
      if (autoSend) {
        if (sendTimer.current) clearTimeout(sendTimer.current);
        setCountdown(1);
        sendTimer.current = setTimeout(() => send(v, "voice"), 1400);
      }
    } else if (sendTimer.current) {
      clearTimeout(sendTimer.current);
      setCountdown(0);
    }
  };

  const visible = open ? feed.slice(-5) : [];

  return (
    <div className="no-print relative z-20 shrink-0 border-t border-line bg-gradient-to-b from-white/[0.015] to-transparent px-3 pb-3 pt-2 sm:px-5">
      <div className="mx-auto w-full max-w-[820px]">
        {/* conversation */}
        <div className="mb-2 flex items-center justify-between px-1">
          <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 text-[11px] text-fg-3 transition hover:text-fg-2">
            <ChevronDown className={cx("size-3.5 transition", !open && "-rotate-90")} />
            Conversation
          </button>
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-fg-3">
            Auto-send after dictation
            <button
              role="switch"
              aria-checked={autoSend}
              onClick={() => setAutoSend((a) => !a)}
              className={cx("relative h-[18px] w-8 rounded-full transition", autoSend ? "bg-brass" : "bg-white/10")}
            >
              <span className={cx("absolute top-0.5 size-[14px] rounded-full bg-white shadow transition-all", autoSend ? "left-4" : "left-0.5")} />
            </button>
          </label>
        </div>

        <div ref={feedRef} className="mb-2 max-h-[25vh] space-y-2 overflow-y-auto px-1 pt-3 [mask-image:linear-gradient(to_bottom,transparent,black_16px)]">
          <AnimatePresence initial={false}>
            {visible.map((f) =>
              f.role === "divider" ? (
                <motion.div key={f.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 py-1">
                  <span className="h-px flex-1 bg-line-2" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-3">{f.text}</span>
                  <span className="h-px flex-1 bg-line-2" />
                </motion.div>
              ) : f.role === "user" ? (
                <motion.div
                  key={f.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="flex justify-end"
                >
                  <div className="max-w-[80%] rounded-2xl rounded-br-md bg-white/[0.07] px-3.5 py-2 text-[13.5px] leading-relaxed text-fg">
                    {f.text}
                    {f.via === "voice" && (
                      <span className="ml-2 inline-flex items-center gap-1 align-middle font-mono text-[9.5px] uppercase tracking-wider text-brass/80">
                        <Mic className="size-3" /> Flow
                      </span>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={f.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start gap-2.5"
                >
                  <Seal size={26} speaking={speaking && f.id === feed[feed.length - 1]?.id} />
                  <div
                    className={cx(
                      "relative min-w-0 max-w-[88%] overflow-hidden rounded-2xl rounded-tl-md border border-line bg-slab/95 py-2.5 pl-4 pr-3.5 text-[13.5px] leading-relaxed text-fg shadow-[0_10px_30px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl",
                      "before:absolute before:inset-y-2.5 before:left-1.5 before:w-[2px] before:rounded-full",
                      TONE[f.tone ?? "info"],
                    )}
                  >
                    <p>{f.text}</p>
                    {f.card && <FeedCardView card={f.card} item={f} onImport={importMeeting} onSay={(t) => send(t, "chip")} />}
                  </div>
                </motion.div>
              ),
            )}
          </AnimatePresence>
          {busy && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2.5">
              <Seal size={26} />
              <div className="shimmer h-8 w-40 rounded-2xl rounded-tl-md" />
            </motion.div>
          )}
        </div>

        {/* input */}
        <div
          className={cx(
            "relative rounded-[22px] border bg-[#16161a]/95 p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.05)] backdrop-blur-2xl transition-colors duration-300",
            flow ? "border-brass/60" : "border-line-2 focus-within:border-white/20",
          )}
        >
          {flow && (
            <motion.div
              layoutId="flow-glow"
              className="pointer-events-none absolute -inset-px rounded-[22px]"
              style={{ boxShadow: "0 0 0 1px rgb(214 173 98 / .35), 0 0 40px -6px rgb(214 173 98 / .45)" }}
            />
          )}
          <div className="flex items-end gap-2">
            <div className={cx("grid size-10 shrink-0 place-items-center rounded-2xl transition", flow ? "bg-brass/20 text-brass" : "bg-white/[0.04] text-fg-3")}>
              {flow ? (
                <span className="bars flex h-4 items-center">
                  <span /><span /><span /><span /><span />
                </span>
              ) : (
                <Mic className="size-[18px]" />
              )}
            </div>
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(text, flow ? "voice" : "typed");
                }
                if (e.key === "Escape") setText("");
              }}
              rows={1}
              placeholder="Hold fn and speak — “Iska 138 ka complaint bana do…”"
              className="max-h-28 min-h-10 flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 text-fg outline-none placeholder:text-fg-3 [field-sizing:content]"
              aria-label="Command"
            />
            <div className="flex items-center gap-2 pb-1 pr-1">
              <span className="hidden items-center gap-1.5 text-[11px] text-fg-3 sm:flex">
                <Kbd>fn</Kbd> Wispr Flow
              </span>
              <button
                onClick={() => send(text, flow ? "voice" : "typed")}
                disabled={!text.trim() || busy}
                className={cx(
                  "relative grid size-9 place-items-center rounded-full transition",
                  text.trim() ? "bg-brass text-[#24190a] hover:bg-brass-2" : "bg-white/[0.06] text-fg-3",
                )}
                aria-label="Send"
              >
                {countdown > 0 && (
                  <svg className="absolute inset-0 -rotate-90" viewBox="0 0 36 36">
                    <motion.circle
                      cx="18" cy="18" r="16.5" fill="none" stroke="currentColor" strokeWidth="2"
                      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: "linear" }}
                    />
                  </svg>
                )}
                <ArrowUp className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {/* try saying */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1">
          <span className="mr-1 flex items-center gap-1 text-[11px] text-fg-3">
            <Sparkles className="size-3 text-brass" /> Try saying
          </span>
          <AnimatePresence mode="popLayout">
            {chips.map((s) => (
              <motion.button
                key={s.label}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                onClick={() => (s.action === "import" ? importMeeting() : s.say && send(s.say, "chip"))}
                className="max-w-full truncate rounded-full border border-line-2 bg-white/[0.03] px-3 py-1 text-[12px] text-fg-2 transition hover:border-brass/50 hover:bg-brass/10 hover:text-fg"
              >
                {s.label}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
