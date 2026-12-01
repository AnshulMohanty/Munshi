"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, BookOpen, FileText, Gavel, Loader2, MessageSquareQuote, Scale, Search } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { useServiceStatus } from "@/lib/client/status";
import { cx } from "@/components/ui/bits";
import { SelfHostCard } from "../SelfHost";

interface Hit {
  id: string;
  caseId: string | null;
  source: string;
  ref: string | null;
  title: string;
  body: string;
  score: number;
  via: ("meaning" | "words" | "spelling")[];
}

const SOURCE: Record<string, { label: string; icon: typeof FileText }> = {
  transcript: { label: "Meeting", icon: MessageSquareQuote },
  fact: { label: "Case card", icon: FileText },
  case: { label: "Case", icon: FileText },
  doc: { label: "Draft", icon: FileText },
  hearing: { label: "Diary", icon: Gavel },
  note: { label: "Client update", icon: MessageSquareQuote },
  law: { label: "Bare act", icon: Scale },
  judgment: { label: "Judgment", icon: BookOpen },
};

const EXAMPLES = [
  "PNB Hazratganj wala cheque",
  "chikan supply wala client",
  "premature complaint",
  "interim compensation kitna mil sakta hai",
  "गुप्ता",
  "company director liability",
];

function highlight(text: string, q: string) {
  const words = q
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);
  if (!words.length) return text;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return text.split(re).map((part, i) => (re.test(part) ? <mark key={i} className="rounded bg-brass/25 px-0.5 text-fg">{part}</mark> : part));
}

export function Ask({ onOpenCase, compact = false }: { onOpenCase?: () => void; compact?: boolean } = {}) {
  const mode = useMunshi((s) => s.mode);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  const status = useServiceStatus();
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ms, setMs] = useState<number | null>(null);

  const run = async (query: string) => {
    if (!query.trim()) return;
    setBusy(true);
    setAsked(query);
    setAnswer(null);
    const t0 = performance.now();
    try {
      if (status?.ai) {
        const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: query }) });
        const d = await r.json();
        setHits(d.hits ?? []);
        setAnswer(d.answer ?? null);
      } else {
        const r = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const d = await r.json();
        setHits(d.hits ?? []);
      }
    } catch {
      setHits([]);
    } finally {
      setMs(Math.round(performance.now() - t0));
      setBusy(false);
    }
  };

  return (
    <div className={compact ? "px-4 pb-5 pt-4 sm:px-5" : "px-5 pb-8 pt-6 sm:px-8"}>
      {compact ? (
        <p className="text-[13px] text-fg-3">Every meeting, case card, draft and client update — plus the NI Act and 14 Supreme Court judgments. By meaning, words or spelling.</p>
      ) : (
        <>
          <h2 className="font-display text-[34px] leading-none text-fg">Ask Munshi</h2>
          <p className="mt-2 max-w-[640px] text-[13.5px] text-fg-3">
            Search every meeting, case card, draft and client update in this chamber — plus the NI Act and fourteen Supreme Court judgments. By meaning, by words, and by spelling, in Hindi or English.
          </p>
        </>
      )}

      {mode === "local" ? (
        <div className={compact ? "mt-4" : "mt-6"}>
          <SelfHostCard
            title="Search every file on your machine"
            why="Ask Munshi searches meetings, drafts, the NI Act and 14 judgments with a search model that runs next to Postgres. This public demo has no database, so search runs on your own copy."
          />
        </div>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(q);
            }}
            className={cx("glass-bar flex items-center gap-3 rounded-2xl px-4 py-2", compact ? "mt-4" : "mt-7")}
          >
            <Search className="size-5 text-fg-3" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Wo case jisme cheque PNB Hazratganj ka tha…"
              className="h-11 flex-1 bg-transparent text-[16px] text-fg outline-none placeholder:text-fg-3"
            />
            <button type="submit" className="btn-brass inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-[13px] font-medium">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />} {status?.ai ? "Ask" : "Search"}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button
                key={e}
                onClick={() => {
                  setQ(e);
                  void run(e);
                }}
                className="rounded-full border border-white/10 px-3 py-1 text-[12px] text-fg-3 transition hover:border-brass/40 hover:text-fg-2"
              >
                {e}
              </button>
            ))}
          </div>
          <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">
            Search model: {status?.search === "ready" ? "local multilingual embeddings · ready" : status?.search === "loading" ? "loading (keywords meanwhile)" : "keywords + spelling"}
            {status?.ai ? " · answers by Claude, from these sources only" : " · add an Anthropic key for written answers"}
          </p>

          {answer && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-7 rounded-2xl border border-brass/30 bg-brass/[0.05] p-5">
              <p className="eyebrow mb-2 text-brass">Answer · grounded in the sources below</p>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg">{answer}</p>
            </motion.div>
          )}

          {hits && (
            <div className="mt-7">
              <p className="mb-3 text-[12.5px] text-fg-3">
                {hits.length} source{hits.length === 1 ? "" : "s"} for “{asked}”{ms !== null ? ` · ${ms} ms` : ""}
              </p>
              <ol className="space-y-2.5">
                {hits.map((h, i) => {
                  const S = SOURCE[h.source] ?? SOURCE.fact;
                  return (
                    <motion.li key={h.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="slab rounded-xl p-4">
                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span className="font-mono text-fg-3">[{i + 1}]</span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-white/10 px-1.5 py-0.5 text-fg-2">
                          <S.icon className="size-3" /> {S.label}
                        </span>
                        <span className="truncate text-fg">{h.title}</span>
                        <span className="ml-auto flex gap-1">
                          {h.via.map((v) => (
                            <span key={v} className={cx("rounded px-1.5 py-0.5 font-mono text-[10px] uppercase", v === "meaning" ? "bg-brass/15 text-brass" : "bg-white/[0.06] text-fg-3")}>
                              {v}
                            </span>
                          ))}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-[13.5px] leading-relaxed text-fg-2">{highlight(h.body, asked)}</p>
                      {h.caseId && (
                        <button
                          onClick={() => {
                            selectCase(h.caseId!);
                            nav?.(`/app/case/${h.caseId}`);
                            onOpenCase?.();
                          }}
                          className="mt-2 text-[12.5px] text-brass hover:text-brass-2"
                        >
                          Open the case →
                        </button>
                      )}
                    </motion.li>
                  );
                })}
              </ol>
            </div>
          )}
        </>
      )}
    </div>
  );
}
