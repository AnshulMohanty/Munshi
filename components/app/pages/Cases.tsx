"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, AudioLines, FileText, Search, Sparkles } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { useUi } from "@/lib/client/ui";
import { limitationFor } from "@/lib/derive";
import { fmtShort } from "@/lib/law/dates";
import { formatINR } from "@/lib/law/hindi";
import { searchKey } from "@/lib/i18n/translit";
import { LANG } from "@/lib/i18n/languages";
import { importMeeting, useMeetings } from "@/lib/client/meetings";
import { LANG_LABEL, type CaseFile, type LangCode } from "@/lib/types";
import { cx } from "@/components/ui/bits";

type Filter = "all" | "action" | "progress" | "filed";
const FILTERS: { k: Filter; label: string }[] = [
  { k: "all", label: "All" },
  { k: "action", label: "Needs action" },
  { k: "progress", label: "In progress" },
  { k: "filed", label: "Filed" },
];

function status(c: CaseFile, asOf: string): { label: string; tone: string; action: boolean } {
  if (c.stage === "filed") {
    const next = c.hearings.map((h) => h.date).filter((d) => d >= asOf).sort()[0];
    return { label: next ? `Next ${fmtShort(next, false)}` : "Filed", tone: "text-fg-2", action: false };
  }
  const lim = limitationFor(c, asOf);
  if (!c.facts.noticeSentDate.value && lim.noticeDeadline) {
    const late = lim.noticeDeadline < asOf;
    return { label: late ? "Notice window closed" : `Notice by ${fmtShort(lim.noticeDeadline, false)}`, tone: late ? "text-sindoor" : "text-saffron", action: true };
  }
  const v = lim.verdict;
  if (v.state === "late") return { label: `Late · ${v.days}d`, tone: "text-sindoor", action: true };
  if (v.state === "on_time") return { label: `${v.days}d to file`, tone: v.days <= 5 ? "text-saffron" : "text-jade", action: v.days <= 5 };
  if (v.state === "premature") return { label: "Too early to file", tone: "text-fg-3", action: false };
  return { label: "Needs facts", tone: "text-fg-3", action: true };
}

export function Cases() {
  const cases = useMunshi((s) => s.cases);
  const asOf = useMunshi((s) => s.asOf);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  const setTranscript = useUi((s) => s.setTranscript);
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const { meetings } = useMeetings();

  const open = (id: string) => {
    selectCase(id);
    nav?.(`/app/case/${id}`);
  };

  const pendingCases = cases.filter((c) => !c.imported);
  const pendingMeetings = meetings.filter((m) => !m.caseId);
  const active = cases.filter((c) => c.imported);

  const rows = useMemo(() => {
    const k = searchKey(q);
    return active
      .map((c) => ({ c, st: status(c, asOf) }))
      .filter(({ c, st }) =>
        filter === "all" ? true : filter === "filed" ? c.stage === "filed" : filter === "action" ? st.action : c.stage !== "filed" && !st.action,
      )
      .filter(({ c }) => !k || searchKey(`${c.title} ${c.clientName} ${c.clientNameHi} ${c.aliases.join(" ")} ${c.facts.accusedName.value ?? ""} ${c.facts.chequeNo.value ?? ""}`).includes(k))
      .sort((a, b) => Number(b.st.action) - Number(a.st.action));
  }, [active, q, filter, asOf]);

  const waitingCount = pendingCases.length + pendingMeetings.length;

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-32 pt-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(32px,3.6vw,48px)] leading-none text-fg">Cases</h1>
          <p className="mt-2 text-[14px] text-fg-3">
            {active.length} matters · Section 138 NI Act
            {waitingCount > 0 && <span className="text-brass"> · {waitingCount} waiting to become cases</span>}
          </p>
        </div>
        <label className="flex h-10 w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 focus-within:border-white/25 sm:w-auto">
          <Search className="size-4 text-fg-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or cheque no. — Gupta or गुप्ता" className="min-w-0 flex-1 bg-transparent text-[13.5px] text-fg outline-none placeholder:text-fg-3 sm:w-[260px]" />
        </label>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* the cases: what an advocate opens this page for */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-full border border-white/10 p-1">
              {FILTERS.map((f) => (
                <button key={f.k} onClick={() => setFilter(f.k)} className={cx("relative rounded-full px-3.5 py-1.5 text-[12.5px] transition", filter === f.k ? "text-fg" : "text-fg-3 hover:text-fg-2")}>
                  {filter === f.k && <motion.span layoutId="case-filter" className="absolute inset-0 rounded-full bg-white/10" transition={{ type: "spring", bounce: 0.2, duration: 0.4 }} />}
                  <span className="relative">{f.label}</span>
                </button>
              ))}
            </div>
            <span className="text-[12.5px] text-fg-3">{rows.length} shown</span>
          </div>
          <ul className="mt-3 space-y-2">
            {rows.map(({ c, st }, i) => {
              const amt = c.facts.amount.value;
              return (
                <motion.li key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.02 }}>
                  <button onClick={() => open(c.id)} className="slab group flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition hover:border-white/15">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-[16px] text-fg-2" style={{ fontFamily: LANG[c.clientLang]?.fontVar }} title={LANG_LABEL[c.clientLang]}>
                      {LANG[c.clientLang]?.glyph}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] text-fg">{c.title}</span>
                      <span className="block truncate text-[12.5px] text-fg-3">
                        <span className="font-deva-sans">{c.clientNameHi}</span> · {c.stage === "filed" ? "Filed" : c.stage === "notice" ? "Notice stage" : "Complaint stage"}
                        {amt ? ` · ₹${formatINR(Number(amt))}` : ""}
                      </span>
                    </span>
                    <span className={cx("shrink-0 font-mono text-[12px]", st.tone)}>{st.label}</span>
                    <ArrowRight className="size-4 shrink-0 text-fg-3 transition group-hover:translate-x-0.5 group-hover:text-fg" />
                  </button>
                </motion.li>
              );
            })}
            {rows.length === 0 && <p className="py-10 text-center text-fg-3">No case matches.</p>}
          </ul>
        </div>

        {/* new matters: meetings that haven't become cases yet */}
        <aside className={cx("rounded-2xl border p-4 lg:sticky lg:top-4", params.get("new") ? "border-brass/50 bg-brass/[0.06]" : "border-white/[0.08] bg-white/[0.02]")}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-[20px] leading-none text-fg">
              <Sparkles className="size-4 text-brass" /> Waiting to become cases
            </h2>
            {waitingCount > 0 && <span className="rounded-full bg-brass/15 px-2 py-0.5 text-[11.5px] text-brass">{waitingCount}</span>}
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-fg-3">New client meetings. Munshi reads each one and keeps the source line for every fact.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => setTranscript(true)} className="btn-ghost inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px]">
              <FileText className="size-3.5" /> Add transcript
            </button>
            <button onClick={() => nav?.("/app/meetings")} className="btn-ghost inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px]">
              <AudioLines className="size-3.5" /> From Notetaker
            </button>
          </div>

          <div className="mt-3 space-y-2 overflow-y-auto border-t border-white/[0.07] pt-3 pr-0.5 [scrollbar-width:thin] lg:max-h-[calc(100dvh-380px)]">
            {waitingCount === 0 && <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-[12.5px] text-fg-3">Nothing waiting. New Notetaker meetings appear here.</p>}
            {pendingCases.map((c) => (
              <div key={c.id} className="rounded-xl border border-brass/30 bg-black/25 p-3">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-brass">
                  <span className="size-1.5 animate-pulse rounded-full bg-brass" /> Ready to import
                </p>
                <p className="mt-1.5 truncate text-[14px] text-fg">{c.meetingTitle || c.title}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="truncate text-[12px] text-fg-3">{c.meetingWhen}</span>
                  <button onClick={() => open(c.id)} className="btn-brass inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-medium">
                    Open &amp; import <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {pendingMeetings.map((m) => (
              <div key={m.id} className="rounded-xl border border-white/[0.08] bg-black/25 p-3">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-fg-3">
                  <AudioLines className="size-3" /> {m.source === "wispr" ? "Wispr Notetaker" : m.source === "upload" ? "Transcript" : "Notetaker"} · {LANG_LABEL[(m.language as LangCode) ?? "hi-IN"] ?? "Hindi"}
                </p>
                <p className="mt-1.5 truncate text-[14px] text-fg">{m.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-fg-3">{m.preview}</p>
                <button
                  disabled={!!busy}
                  onClick={async () => {
                    setBusy(m.id);
                    try {
                      const id = await importMeeting(m.id);
                      if (id) open(id);
                    } finally {
                      setBusy(null);
                    }
                  }}
                  className="btn-ghost mt-2 inline-flex h-8 items-center rounded-full px-3 text-[12px]"
                >
                  {busy === m.id ? "Reading the meeting…" : "Make a case"}
                </button>
              </div>
            ))}
          </div>

        </aside>
      </div>
    </div>
  );
}
