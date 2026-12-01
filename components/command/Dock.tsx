"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, ChevronDown, Loader2, Mic, MicOff, Search, Square } from "lucide-react";
import { Ask } from "@/components/app/pages/Ask";
import { useUi, type DockTab } from "@/lib/client/ui";
import { useActiveCase, useMunshi, type FeedItem } from "@/lib/store";
import { limitationFor } from "@/lib/derive";
import { suggestions } from "@/lib/commands/suggest";
import { useMic } from "@/lib/client/mic";
import { useServiceStatus } from "@/lib/client/status";
import { Mark } from "@/components/brand/Logo";
import { FeedCardView } from "./Cards";
import { cx } from "../ui/bits";

const TONE: Record<NonNullable<FeedItem["tone"]>, string> = {
  info: "before:bg-white/20",
  ok: "before:bg-jade",
  warn: "before:bg-saffron",
  alert: "before:bg-sindoor",
};

const isEditable = (el: Element | null) =>
  !!el && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable);

/**
 * The command bar. Wispr Flow (hold fn) types into it from anywhere on the page; Munshi's own
 * microphone is the backup. A web page cannot see the fn key — macOS keeps it — so we watch for
 * the text Flow delivers instead: a burst of characters, a paste, or a value set by accessibility.
 */
export function Dock() {
  const feed = useMunshi((s) => s.feed);
  const busy = useMunshi((s) => s.busy);
  const pending = useMunshi((s) => s.pending);
  const submit = useMunshi((s) => s.submit);
  const importMeeting = useMunshi((s) => s.importMeeting);
  const speaking = useMunshi((s) => s.speaking);
  const autoSend = useMunshi((s) => s.autoSend);
  const setAutoSend = useMunshi((s) => s.setAutoSend);
  const asOf = useMunshi((s) => s.asOf);
  const ready = useMunshi((s) => s.ready);
  const c = useActiveCase();
  const status = useServiceStatus();

  const [text, setText] = useState("");
  const path = usePathname();
  const onCase = path.startsWith("/app/case/");
  // away from a case, suggest things that make sense for the whole chamber
  const chamberChips = [
    { label: "Aaj kitni peshi hai?" },
    { label: "Kal kitni peshi hai?" },
    { label: "Gupta case kholo" },
    { label: "Sharma case, agli tareekh 22 December" },
  ];
  // the dock is a small button until it is opened; it opens by itself when Munshi has something new to say
  const tab = useUi((s) => s.dock);
  const openDock = useUi((s) => s.openDock);
  const closeDock = useUi((s) => s.closeDock);
  const isOpen = tab !== null;
  const [seenFeed, setSeenFeed] = useState(feed.length);
  if (feed.length !== seenFeed) {
    setSeenFeed(feed.length);
    if (feed.length > seenFeed && feed[feed.length - 1]?.role === "munshi" && !useUi.getState().dock) openDock("talk");
  }
  const [expanded, setExpanded] = useState(false);
  const [flow, setFlow] = useState(false);
  const [countdown, setCountdown] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const textRef = useRef("");
  const flowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viaRef = useRef<FeedItem["via"]>("typed");

  const late = c ? limitationFor(c, asOf).verdict.state === "late" : false;
  const caseChips = c ? suggestions({ c, pendingKind: pending?.kind ?? null, late }) : [];
  const chips: { label: string; say?: string; action?: "import" }[] = onCase ? caseChips : chamberChips;

  const focusBar = useCallback(() => {
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el && !isEditable(document.activeElement)) el.focus({ preventScroll: true });
    });
  }, []);

  const setValue = (v: string) => {
    textRef.current = v;
    setText(v);
  };

  const send = useCallback(
    (value: string, via: FeedItem["via"]) => {
      if (sendTimer.current) clearTimeout(sendTimer.current);
      setCountdown(false);
      if (!value.trim()) return;
      setValue("");
      void submit(value, via);
      focusBar();
    },
    [submit, focusBar],
  );

  /** Text arrived in one go — that is how dictation (Flow, or our mic) looks. */
  const onDictated = useCallback(
    (v: string, via: FeedItem["via"] = "voice") => {
      viaRef.current = via;
      setFlow(true);
      if (flowTimer.current) clearTimeout(flowTimer.current);
      flowTimer.current = setTimeout(() => setFlow(false), 1600);
      if (autoSend) {
        if (sendTimer.current) clearTimeout(sendTimer.current);
        setCountdown(true);
        sendTimer.current = setTimeout(() => send(textRef.current, "voice"), 1500);
      }
      void v;
    },
    [autoSend, send, setCountdown],
  );

  const mic = useMic({
    sarvam: !!status?.stt,
    lang: "hi-IN",
    onInterim: (t) => setValue(t),
    onFinal: (t) => {
      setValue(t);
      onDictated(t, "voice");
    },
    onError: (m) => {
      setMicError(m);
      setTimeout(() => setMicError(null), 4000);
    },
  });

  // newest message in view
  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [feed.length, busy, expanded]);

  // keep the bar ready for Flow: focused on load and after every reply
  useEffect(() => {
    if (ready) focusBar();
  }, [ready, feed.length, focusBar]);

  // Flow (or any paste) aimed at the page rather than a field lands in the command bar
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isEditable(document.activeElement)) return;
      const t = e.clipboardData?.getData("text/plain") ?? "";
      if (!t.trim()) return;
      e.preventDefault();
      const next = (textRef.current ? textRef.current + " " : "") + t.trim();
      openDock("talk");
      setValue(next);
      focusBar();
      onDictated(next, "voice");
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        useUi.getState().toggleDock();
        return;
      }
      if (e.key === "Escape" && useUi.getState().dock && !useUi.getState().transcript) {
        // Esc in a field with text clears it first (handled there); otherwise it minimises
        if (isEditable(document.activeElement) && (document.activeElement as HTMLInputElement).value) return;
        closeDock();
        return;
      }
      if (isEditable(document.activeElement)) return;
      if (e.key === "/") {
        e.preventDefault();
        openDock("talk");
        focusBar();
        return;
      }
      // typing anywhere goes to an open command bar
      if (useUi.getState().dock === "talk" && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && /\S/.test(e.key)) {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKey);
    window.addEventListener("focus", focusBar);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("focus", focusBar);
    };
  }, [onDictated, focusBar, openDock, closeDock]);

  // some dictation tools set the field's value directly without an input event
  useEffect(() => {
    const t = setInterval(() => {
      const el = inputRef.current;
      if (el && el.value !== textRef.current) {
        const grew = el.value.length - textRef.current.length;
        setValue(el.value);
        if (grew >= 4) onDictated(el.value, "voice");
      }
    }, 200);
    return () => clearInterval(t);
  }, [onDictated]);

  // hold Space in an empty bar = push-to-talk with Munshi's mic
  const spaceDown = useRef<number | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onChange = (v: string, inputType?: string) => {
    const grew = v.length - textRef.current.length;
    setValue(v);
    const dictated = inputType === "insertFromPaste" || inputType === "insertReplacementText" || inputType === "insertFromDrop" || grew >= 5;
    if (dictated) onDictated(v, "voice");
    else if (sendTimer.current) {
      clearTimeout(sendTimer.current);
      setCountdown(false);
      viaRef.current = "typed";
    }
  };

  const visible = expanded ? feed : feed.slice(-4);
  const listening = mic.state === "listening";

  const tabs: { k: DockTab; label: string; icon: typeof Mic }[] = [
    { k: "talk", label: "Talk", icon: Mic },
    { k: "search", label: "Search files", icon: Search },
  ];

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 grid grid-cols-[minmax(0,1fr)] justify-items-center px-3 pb-3 [grid-template-areas:'d'] sm:px-6 sm:pb-5">
      <AnimatePresence initial={false}>
        {!isOpen ? (
          <motion.button
            key="pill"
            onClick={() => openDock()}
            initial={{ opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", bounce: 0.25, duration: 0.5, delay: 0.08 } }}
            exit={{ opacity: 0, y: 6, scale: 0.9, transition: { duration: 0.16 } }}
            className="dock-pill tray pointer-events-auto flex h-[54px] items-center gap-3 self-end rounded-full pl-2 pr-2.5 [grid-area:d]"
            aria-label="Open Ask Munshi"
          >
            <span className={cx("grid size-[38px] place-items-center rounded-full bg-brass/[0.12] ring-1 ring-brass/30", (busy || speaking) && "pulse-ring")}>
              <Mark size={20} />
            </span>
            <span className="text-left">
              <span className="block text-[14px] font-medium leading-tight text-fg">Ask Munshi</span>
              <span className="hidden text-[11.5px] leading-tight text-fg-3 sm:block">Speak a command or search your files</span>
            </span>
            <kbd className="ml-1 hidden rounded-md border border-white/15 px-1.5 py-0.5 font-mono text-[10.5px] text-fg-3 sm:inline">⌘K</kbd>
            <span className="grid size-8 place-items-center rounded-full bg-white/[0.06] text-fg-2">
              <Mic className="size-4" />
            </span>
          </motion.button>
        ) : (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 28, scale: 0.9, clipPath: "inset(78% 32% 0% 32% round 28px)" }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              clipPath: "inset(0% 0% 0% 0% round 28px)",
              transition: { type: "spring", bounce: 0.16, duration: 0.55 },
            }}
            exit={{ opacity: 0, y: 24, scale: 0.94, clipPath: "inset(70% 30% 0% 30% round 28px)", transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] } }}
            style={{ transformOrigin: "50% 100%" }}
            className="tray pointer-events-auto relative w-full max-w-[820px] self-end rounded-[28px] p-2 [grid-area:d]"
            role="dialog"
            aria-label="Ask Munshi"
          >
            {/* header: two tabs and minimise */}
            <div className="flex items-center justify-between gap-2 px-1 pb-1.5 pt-0.5">
              <div className="flex items-center gap-1 rounded-full bg-black/30 p-1 ring-1 ring-white/[0.06]" role="tablist">
                {tabs.map((t) => (
                  <button
                    key={t.k}
                    role="tab"
                    aria-selected={tab === t.k}
                    onClick={() => openDock(t.k)}
                    className={cx("relative flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] transition-colors", tab === t.k ? "text-[#24190a]" : "text-fg-2 hover:text-fg")}
                  >
                    {tab === t.k && <motion.span layoutId="dock-tab" className="absolute inset-0 rounded-full bg-brass" transition={{ type: "spring", bounce: 0.2, duration: 0.4 }} />}
                    <t.icon className="relative size-3.5" />
                    <span className="relative font-medium">{t.label}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden font-mono text-[10.5px] text-fg-3 sm:inline">
                  <kbd className="rounded border border-white/15 px-1">⌘K</kbd> or <kbd className="rounded border border-white/15 px-1">esc</kbd> to minimise
                </span>
                <button
                  onClick={closeDock}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-white/[0.05] pl-2.5 pr-3 text-[12px] text-fg-2 ring-1 ring-white/[0.08] transition hover:bg-white/[0.1] hover:text-fg"
                  aria-label="Minimise Ask Munshi"
                  title="Minimise"
                >
                  <ChevronDown className="size-4" /> <span className="hidden min-[400px]:inline">Minimise</span>
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {tab === "search" ? (
                <motion.div
                  key="search"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="max-h-[min(68vh,660px)] overflow-y-auto rounded-[22px] border border-white/[0.06] bg-black/20"
                >
                  <Ask compact onOpenCase={closeDock} />
                </motion.div>
              ) : (
                <motion.div key="talk" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
                {/* conversation */}
                <AnimatePresence initial={false}>
                  {visible.length > 0 && (
                    <motion.div
                      key="feed"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 12 }}
                      className="relative mb-1"
                    >
                      <div
                        ref={feedRef}
                        className={cx(
                          "space-y-2.5 overflow-y-auto px-2 pb-1 pt-3 [mask-image:linear-gradient(to_bottom,transparent,black_16px)]",
                          expanded ? "max-h-[52vh]" : "max-h-[30vh]",
                        )}
                      >
                        {visible.map((f) =>
                          f.role === "divider" ? (
                            <div key={f.id} className="flex items-center gap-3 py-1">
                              <span className="h-px flex-1 bg-white/10" />
                              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-3">{f.text}</span>
                              <span className="h-px flex-1 bg-white/10" />
                            </div>
                          ) : f.role === "user" ? (
                            <motion.div key={f.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
                              <div className="max-w-[82%] rounded-2xl rounded-br-md bg-brass/[0.12] px-3.5 py-2 text-[13.5px] leading-relaxed text-fg ring-1 ring-brass/20">
                                {f.text}
                                {f.via === "voice" && (
                                  <span className="ml-2 inline-flex items-center gap-1 align-middle font-mono text-[9.5px] uppercase tracking-wider text-brass/80">
                                    <Mic className="size-3" /> voice
                                  </span>
                                )}
                              </div>
                            </motion.div>
                          ) : (
                            <motion.div
                              key={f.id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                              className="flex items-start gap-2.5"
                            >
                              <span className={cx("mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-[#1b1a1e] ring-1 ring-white/10", speaking && f.id === feed[feed.length - 1]?.id && "pulse-ring")}>
                                <Mark size={16} />
                              </span>
                              <div
                                className={cx(
                                  "relative min-w-0 max-w-[90%] overflow-hidden rounded-2xl rounded-tl-md bg-white/[0.045] py-2.5 pl-4 pr-3.5 text-[13.5px] leading-relaxed text-fg ring-1 ring-white/[0.06]",
                                  "before:absolute before:inset-y-2.5 before:left-1.5 before:w-[2px] before:rounded-full",
                                  TONE[f.tone ?? "info"],
                                )}
                              >
                                <p>{f.text}</p>
                                {f.card && <FeedCardView card={f.card} item={f} onImport={() => importMeeting()} onSay={(t) => send(t, "chip")} />}
                              </div>
                            </motion.div>
                          ),
                        )}
                        {busy && (
                          <div className="flex items-center gap-2.5">
                            <span className="grid size-7 place-items-center rounded-full bg-[#1b1a1e] ring-1 ring-white/10">
                              <Mark size={16} />
                            </span>
                            <div className="shimmer h-8 w-40 rounded-2xl rounded-tl-md" />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>


                {/* suggestions */}
                {chips.length > 0 && !text && (
                  <div className="mb-1.5 flex gap-1.5 overflow-x-auto px-1.5 pb-0.5 pt-1 [scrollbar-width:none]">
                    {chips.slice(0, 4).map((chip) => (
                      <button
                        key={chip.label}
                        onClick={() => (chip.action === "import" ? importMeeting() : send(chip.say ?? chip.label, "chip"))}
                        className="shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[12px] text-fg-2 transition hover:border-brass/40 hover:text-fg"
                      >
                        {chip.action ? chip.label : `“${chip.label}”`}
                      </button>
                    ))}
                  </div>
                )}


                {/* the capsule */}
                <div
                  className={cx(
                    "relative rounded-[22px] border border-white/[0.08] bg-black/30 p-2 transition-[box-shadow,border-color] duration-300",
                    (flow || listening) && "!border-brass/60 shadow-[0_0_0_1px_rgb(214_173_98/0.35),0_0_50px_-8px_rgb(214_173_98/0.5)]",
                  )}
                >
                  <div className="flex items-end gap-2">
                    <button
                      onPointerDown={(e) => {
                        e.preventDefault();
                        if (listening) mic.stop();
                        else void mic.start();
                      }}
                      disabled={mic.state === "working"}
                      className={cx(
                        "relative grid size-11 shrink-0 place-items-center rounded-2xl transition",
                        listening ? "bg-brass text-[#24190a]" : flow ? "bg-brass/20 text-brass" : "bg-white/[0.05] text-fg-2 hover:bg-white/[0.09] hover:text-fg",
                      )}
                      aria-label={listening ? "Stop listening" : "Speak to Munshi"}
                      title={mic.engine === "none" ? "Use Wispr Flow (hold fn) — this browser has no speech recognition" : "Click to speak, or hold Space in an empty bar"}
                    >
                      {mic.state === "working" ? (
                        <Loader2 className="size-[18px] animate-spin" />
                      ) : listening ? (
                        <>
                          <span className="absolute inset-0 rounded-2xl bg-brass/40" style={{ transform: `scale(${1 + mic.level * 0.5})`, opacity: 0.6, transition: "transform 80ms" }} />
                          <Square className="relative size-4 fill-current" />
                        </>
                      ) : flow ? (
                        <span className="bars flex h-4 items-center">
                          <span /><span /><span /><span /><span />
                        </span>
                      ) : mic.engine === "none" ? (
                        <MicOff className="size-[18px]" />
                      ) : (
                        <Mic className="size-[18px]" />
                      )}
                    </button>
                    <textarea
                      ref={inputRef}
                      value={text}
                      autoFocus
                      onChange={(e) => onChange(e.target.value, (e.nativeEvent as InputEvent).inputType)}
                      onKeyDown={(e) => {
                        if (e.key === " " && !textRef.current && !e.repeat && mic.engine !== "none") {
                          e.preventDefault();
                          spaceDown.current = Date.now();
                          holdTimer.current = setTimeout(() => void mic.start(), 220);
                          return;
                        }
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          send(text, flow || viaRef.current === "voice" ? "voice" : "typed");
                        }
                        if (e.key === "Escape") {
                          if (!textRef.current) return; // the window handler minimises the dock
                          e.stopPropagation();
                          e.nativeEvent.stopImmediatePropagation();
                          setValue("");
                          if (sendTimer.current) clearTimeout(sendTimer.current);
                          setCountdown(false);
                        }
                      }}
                      onKeyUp={(e) => {
                        if (e.key === " " && spaceDown.current) {
                          const held = Date.now() - spaceDown.current;
                          spaceDown.current = null;
                          if (holdTimer.current) clearTimeout(holdTimer.current);
                          if (held < 220) setValue(" ".trimStart());
                          else mic.stop();
                        }
                      }}
                      rows={1}
                      placeholder={listening ? "Listening… speak in Hindi, Hinglish or English" : "Hold fn and speak — “Iska 138 ka complaint bana do…”"}
                      className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-6 text-fg outline-none placeholder:text-fg-3 [field-sizing:content]"
                      aria-label="Command"
                    />
                    <div className="flex items-center gap-1.5 pb-1 pr-1">
                      <button
                        onClick={() => send(text, flow || viaRef.current === "voice" ? "voice" : "typed")}
                        disabled={!text.trim() || busy}
                        className={cx(
                          "relative grid size-9 place-items-center rounded-full transition",
                          text.trim() ? "bg-brass text-[#24190a] hover:bg-brass-2" : "bg-white/[0.06] text-fg-3",
                        )}
                        aria-label="Send"
                      >
                        {countdown && (
                          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 36 36">
                            <motion.circle
                              cx="18"
                              cy="18"
                              r="16.5"
                              fill="none"
                              stroke="#24190a"
                              strokeWidth="2"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 1.5, ease: "linear" }}
                            />
                          </svg>
                        )}
                        <ArrowUp className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-2 pb-0.5 pt-1.5 text-[11px] text-fg-3">
                    <span className="truncate">
                      {micError ? (
                        <span className="text-saffron">{micError}</span>
                      ) : countdown ? (
                        <span className="text-brass">Sending… keep typing or press Esc to stop</span>
                      ) : (
                        <>
                          <kbd className="rounded border border-white/15 px-1 font-mono text-[10px]">fn</kbd> Wispr Flow ·{" "}
                          <kbd className="rounded border border-white/15 px-1 font-mono text-[10px]">space</kbd> hold for Munshi&apos;s mic
                          {mic.engine === "sarvam" ? " (Sarvam)" : mic.engine === "browser" ? " (browser)" : ""}
                        </>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      {feed.length > 4 && (
                        <button onClick={() => setExpanded((x) => !x)} className="hover:text-fg-2">
                          {expanded ? "Less" : "History"}
                        </button>
                      )}
                      <label className="flex cursor-pointer items-center gap-1.5">
                        Auto-send
                        <button
                          role="switch"
                          aria-checked={autoSend}
                          onClick={() => setAutoSend(!autoSend)}
                          className={cx("relative h-4 w-7 rounded-full transition", autoSend ? "bg-brass" : "bg-white/15")}
                        >
                          <span className={cx("absolute top-0.5 size-3 rounded-full bg-white shadow transition-all", autoSend ? "left-3.5" : "left-0.5")} />
                        </button>
                      </label>
                    </span>
                  </div>
                </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
