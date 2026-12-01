"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AudioLines, CheckCircle2, FileUp, Link2, Loader2, RefreshCw, Unplug } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { importMeeting, localCaseFromLines, useMeetings } from "@/lib/client/meetings";
import { parseTranscript } from "@/lib/intake/parse-transcript";
import { LANG_LABEL, type LangCode } from "@/lib/types";
import { cx } from "@/components/ui/bits";
import { SelfHostCard } from "../SelfHost";

interface WisprStatus {
  connected: boolean;
  serverUrl: string | null;
  serverUrlFromEnv?: boolean;
  tools: string[];
  lastError: string | null;
}
interface WisprMeeting {
  id: string;
  title: string;
  startedAt?: string;
  durationSec?: number;
  participants?: string[];
  summary?: string;
}

function when(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function Meetings() {
  const mode = useMunshi((s) => s.mode);
  const asOf = useMunshi((s) => s.asOf);
  const addCase = useMunshi((s) => s.addCase);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  const params = useSearchParams();
  const { meetings, loading, reload } = useMeetings();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ tone: "ok" | "warn"; text: string } | null>(
    params.get("wispr") === "connected"
      ? { tone: "ok", text: "Wispr Notetaker is connected. Your meetings are below." }
      : params.get("wispr") === "error"
        ? { tone: "warn", text: `Wispr sign-in didn't finish: ${params.get("message") ?? "unknown error"}` }
        : null,
  );

  // Wispr
  const [ws, setWs] = useState<WisprStatus | null>(null);
  const [url, setUrl] = useState("");
  const [wMeetings, setWMeetings] = useState<WisprMeeting[] | null>(null);
  const [wErr, setWErr] = useState<string | null>(null);
  const [wBusy, setWBusy] = useState(false);

  const loadWispr = useCallback(async () => {
    if (mode !== "remote") return;
    const s = (await fetch("/api/wispr/status").then((r) => r.json()).catch(() => null)) as WisprStatus | null;
    setWs(s);
    if (s?.serverUrl) setUrl(s.serverUrl);
    if (s?.connected) {
      setWBusy(true);
      const r = await fetch("/api/wispr/meetings?limit=20");
      const d = await r.json().catch(() => ({}));
      setWBusy(false);
      if (r.ok) {
        setWMeetings(d.meetings ?? []);
        setWErr(null);
      } else {
        setWErr(`${d.message ?? d.error ?? "Could not list meetings"}${d.hint ? ` — ${d.hint}` : ""}`);
        if (d.url) setWErr(`${d.message ?? "Sign in again"}`);
      }
    }
  }, [mode]);

  useEffect(() => {
    const t = setTimeout(() => void loadWispr(), 0);
    return () => clearTimeout(t);
  }, [loadWispr]);

  const connect = async () => {
    setWBusy(true);
    setWErr(null);
    const r = await fetch("/api/wispr/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serverUrl: url.trim() || undefined }),
    });
    const d = await r.json().catch(() => ({}));
    setWBusy(false);
    if (d.status === "redirect" && d.url) {
      window.location.href = d.url;
      return;
    }
    if (d.status === "connected") {
      setNote({ tone: "ok", text: "Wispr Notetaker is connected." });
      void loadWispr();
      return;
    }
    setWErr(`${d.message ?? d.error ?? "Could not connect"}${d.hint ? ` — ${d.hint}` : ""}`);
  };

  const disconnect = async () => {
    await fetch("/api/wispr/disconnect", { method: "POST" });
    setWMeetings(null);
    void loadWispr();
  };

  const openCase = (id: string) => {
    selectCase(id);
    nav?.(`/app/case/${id}`);
  };

  const pull = async (id: string) => {
    setBusy(id);
    try {
      const r = await fetch("/api/meetings/pull", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ wisprId: id }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.message ?? d.error ?? "Could not bring it in");
      setNote({ tone: "ok", text: "Added. It's waiting in Cases — open Cases to make it a case." });
      void reload();
    } catch (e) {
      setNote({ tone: "warn", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const make = async (id: string, wispr = false) => {
    setBusy(id);
    try {
      const caseId = await importMeeting(id, { wispr });
      if (caseId) openCase(caseId);
    } catch (e) {
      setNote({ tone: "warn", text: (e as Error).message });
    } finally {
      setBusy(null);
      void reload();
    }
  };

  // paste / upload
  const [paste, setPaste] = useState("");
  const [title, setTitle] = useState("");
  const [lang, setLang] = useState<LangCode>("hi-IN");
  const fileRef = useRef<HTMLInputElement>(null);
  const preview = paste.trim().length > 30 ? parseTranscript(paste).length : 0;

  const savePaste = async () => {
    if (!paste.trim()) return;
    setBusy("paste");
    try {
      if (mode === "local") {
        const lines = parseTranscript(paste);
        const c = localCaseFromLines(title || "Uploaded meeting", lines, lang, asOf);
        addCase(c, false);
        setNote({ tone: "ok", text: "Added. It's waiting in Cases." });
        setPaste("");
        return;
      }
      const r = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: paste, title: title || "Uploaded meeting", language: lang }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "upload failed");
      setPaste("");
      setTitle("");
      setNote({ tone: "ok", text: "Added. It's waiting in Cases — open Cases to make it a case." });
      void reload();
    } catch (e) {
      setNote({ tone: "warn", text: (e as Error).message === "too_short" ? "That transcript is too short." : (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-32 pt-8 sm:px-8">
      <h1 className="font-display text-[clamp(32px,3.6vw,48px)] leading-none text-fg">Meetings</h1>
      <p className="mt-2 max-w-[680px] text-[14px] text-fg-3">
        Client meetings recorded on Wispr Notetaker become case files. Every fact Munshi pulls out keeps the line it came from.
      </p>

      <AnimatePresence>
        {note && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cx("mt-5 rounded-xl border px-4 py-3 text-[13.5px]", note.tone === "ok" ? "border-jade/30 bg-jade/10 text-jade" : "border-saffron/30 bg-saffron/10 text-saffron")}
            onClick={() => setNote(null)}
          >
            {note.text}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        {/* Wispr */}
        <section className="slab rounded-2xl p-5">
          <header className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Live · Wispr Notetaker</p>
              <h2 className="mt-1 font-display text-[24px] text-fg">Your Notetaker meetings</h2>
            </div>
            <span className={cx("flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px]", ws?.connected ? "border-jade/30 text-jade" : mode === "local" ? "border-brass/30 text-brass" : "border-white/10 text-fg-3")}>
              <span className={cx("size-1.5 rounded-full", ws?.connected ? "bg-jade" : mode === "local" ? "bg-brass" : "bg-white/30")} />
              {ws?.connected ? "Connected" : mode === "local" ? "Self-hosted" : "Not connected"}
            </span>
          </header>

          {mode === "local" ? (
            <div className="mt-4">
              <SelfHostCard
                title="Connect Wispr Notetaker on your machine"
                why="This public demo keeps your chamber in the browser, so it can't hold a Wispr sign-in. On your own copy, a Connect Wispr button appears right here and your Notetaker meetings list below it."
              >
                <p className="text-[13px] text-fg-2">Meanwhile, the demo chamber already has five Notetaker meetings waiting.</p>
                <Link href="/app/cases" className="btn-brass mt-3 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium">
                  <AudioLines className="size-4" /> Open the sample meetings
                </Link>
              </SelfHostCard>
            </div>
          ) : !ws?.connected ? (
            <div className="mt-4 space-y-3">
              <p className="text-[13.5px] leading-relaxed text-fg-2">
                Open <span className="text-fg">Wispr Flow → Settings → MCP</span>, copy the <span className="text-fg">Server URL</span>, paste it here and sign in. Access is read-only.
              </p>
              <div className="flex gap-2">
                <label className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 focus-within:border-brass/50">
                  <Link2 className="size-4 text-fg-3" />
                  <input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder={ws?.serverUrlFromEnv ? "Using WISPR_MCP_URL from the server" : "https://…  (Wispr MCP server URL)"}
                    className="w-full bg-transparent text-[13px] text-fg outline-none placeholder:text-fg-3"
                  />
                </label>
                <button onClick={connect} disabled={wBusy} className="btn-brass inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13px] font-medium">
                  {wBusy ? <Loader2 className="size-4 animate-spin" /> : <AudioLines className="size-4" />} Connect Wispr
                </button>
              </div>
              {wErr && <p className="text-[12.5px] text-saffron">{wErr}</p>}
            </div>
          ) : (
            <div className="mt-4">
              <div className="mb-3 flex items-center justify-between text-[12px] text-fg-3">
                <span className="truncate">{ws.serverUrl}</span>
                <span className="flex gap-3">
                  <button onClick={() => void loadWispr()} className="flex items-center gap-1 hover:text-fg-2">
                    <RefreshCw className="size-3.5" /> Refresh
                  </button>
                  <button onClick={disconnect} className="flex items-center gap-1 hover:text-fg-2">
                    <Unplug className="size-3.5" /> Disconnect
                  </button>
                </span>
              </div>
              {wBusy && <div className="shimmer h-16 rounded-xl" />}
              {wErr && <p className="mb-2 text-[12.5px] text-saffron">{wErr}</p>}
              <ul className="space-y-2">
                {wMeetings?.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] text-fg">{m.title}</p>
                      <p className="truncate text-[12px] text-fg-3">
                        {when(m.startedAt)}
                        {m.participants?.length ? ` · ${m.participants.slice(0, 3).join(", ")}` : ""}
                      </p>
                    </div>
                    <button onClick={() => pull(m.id)} disabled={!!busy} className="btn-ghost inline-flex h-8 items-center rounded-full px-3 text-[12px]">
                      {busy === m.id ? "Bringing in…" : "Add to Cases"}
                    </button>
                  </li>
                ))}
                {wMeetings && wMeetings.length === 0 && <p className="text-[13px] text-fg-3">No meetings yet. Record a client meeting on Notetaker and refresh.</p>}
              </ul>
            </div>
          )}
        </section>

        {/* paste */}
        <section className="slab rounded-2xl p-5">
          <p className="eyebrow">Any transcript</p>
          <h2 className="mt-1 font-display text-[24px] text-fg">Paste or upload</h2>
          <p className="mt-2 text-[13px] text-fg-3">Plain text, “Name: line”, WebVTT, SRT or JSON segments.</p>
          <div className="mt-3 flex gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting title"
              className="h-9 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 text-[13px] text-fg outline-none placeholder:text-fg-3 focus:border-brass/50"
            />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LangCode)}
              className="h-9 rounded-lg border border-white/10 bg-black/40 px-2 text-[12.5px] text-fg-2 outline-none"
              aria-label="Client's language"
            >
              {(Object.keys(LANG_LABEL) as LangCode[]).map((l) => (
                <option key={l} value={l}>
                  {LANG_LABEL[l]}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            rows={7}
            placeholder={"[00:04] Advocate: Haan ji, bataiye kya hua?\n[00:09] Client: Mohit Saxena ne mujhse dedh lakh udhaar liye the…"}
            className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-black/20 p-3 font-mono text-[12px] leading-relaxed text-fg outline-none placeholder:text-fg-3 focus:border-brass/50"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[12px] text-fg-3">{preview ? `${preview} lines recognised` : ""}</span>
            <span className="flex gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.vtt,.srt,.json,.md,text/plain"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setPaste(await f.text());
                    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
                  }
                }}
              />
              <button onClick={() => fileRef.current?.click()} className="btn-ghost inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px]">
                <FileUp className="size-4" /> File
              </button>
              <button onClick={savePaste} disabled={!paste.trim() || !!busy} className="btn-brass inline-flex h-9 items-center rounded-full px-4 text-[12.5px] font-medium">
                {busy === "paste" ? "Reading…" : "Add to Cases"}
              </button>
            </span>
          </div>
        </section>
      </div>

      {/* stored */}
      <section className="mt-4 slab rounded-2xl p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[24px] text-fg">All meetings</h2>
          <Link href="/app/cases" className="text-[12.5px] text-brass hover:text-brass-2">
            Make cases in Cases →
          </Link>
        </div>
        {loading && <div className="shimmer mt-4 h-20 rounded-xl" />}
        <ul className="mt-3 divide-y divide-white/[0.06]">
          {meetings.map((m) => (
            <li key={m.id} className="flex items-center gap-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-fg-3">
                <AudioLines className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] text-fg">{m.title}</p>
                <p className="truncate text-[12px] text-fg-3">
                  {m.source === "wispr" ? "Wispr Notetaker" : m.source === "upload" ? "Uploaded" : "Notetaker sample"} · {LANG_LABEL[(m.language as LangCode) ?? "hi-IN"] ?? "Hindi"} · {m.lineCount} lines
                </p>
              </div>
              {m.caseId ? (
                <button onClick={() => openCase(m.caseId!)} className="inline-flex shrink-0 items-center gap-1.5 text-[12.5px] text-jade">
                  <CheckCircle2 className="size-4" /> Open case
                </button>
              ) : (
                <Link href="/app/cases" className="shrink-0 rounded-full border border-brass/30 px-3 py-1 text-[11.5px] text-brass">
                  Waiting in Cases
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
