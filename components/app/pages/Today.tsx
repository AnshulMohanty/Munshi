"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, AudioLines, FileText } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { useUi } from "@/lib/client/ui";
import { limitationFor } from "@/lib/derive";
import { EN_WEEKDAYS, fmtShort, HI_WEEKDAYS, weekday } from "@/lib/law/dates";
import { deadlineWatch } from "@/lib/client/deadlines";
import { useMeetings } from "@/lib/client/meetings";
import { LANG } from "@/lib/i18n/languages";
import { LANG_LABEL, type CaseFile } from "@/lib/types";
import { cx } from "@/components/ui/bits";

const ease = [0.16, 1, 0.3, 1] as const;
const TONE = {
  alert: "border-sindoor/40 bg-sindoor/10 text-sindoor",
  warn: "border-saffron/35 bg-saffron/10 text-saffron",
  ok: "border-jade/30 bg-jade/10 text-jade",
  idle: "border-white/10 bg-white/[0.04] text-fg-3",
};

function greetingWord() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** The latest thing that happened in a case, in one line. */
function latest(c: CaseFile, asOf: string): { line: string; at: number; next: string | null } {
  const next = c.hearings.map((h) => h.date).filter((d) => d >= asOf).sort()[0] ?? null;
  const events: { line: string; at: number }[] = [
    ...c.docs.map((d) => ({ line: `${d.kind === "complaint" ? "Complaint" : d.kind === "condonation" ? "Condonation" : d.kind[0].toUpperCase() + d.kind.slice(1)} drafted`, at: d.createdAt })),
    ...c.hearings.map((h) => ({ line: `Next date set · ${h.purpose}`, at: h.createdAt })),
    ...c.notes.filter((n) => n.status !== "draft").map((n) => ({ line: `Client update ${n.status}`, at: n.createdAt })),
  ];
  const last = events.sort((a, b) => b.at - a.at)[0];
  if (!c.imported) return { line: "Meeting ready to import", at: Date.now(), next };
  const v = c.stage !== "filed" ? limitationFor(c, asOf).verdict : null;
  const line = v?.state === "late" ? `Late by ${v.days} days · condonation needed` : last?.line ?? (c.stage === "filed" ? "Filed" : "Drafting");
  return { line, at: last?.at ?? 0, next };
}

export function Today() {
  const cases = useMunshi((s) => s.cases);
  const asOf = useMunshi((s) => s.asOf);
  const user = useMunshi((s) => s.user);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  const setTranscript = useUi((s) => s.setTranscript);
  const [hello] = useState(greetingWord);

  const today = useMemo(() => cases.flatMap((c) => c.hearings.filter((h) => h.date === asOf).map((h) => ({ c, h }))), [cases, asOf]);
  const urgent = useMemo(() => deadlineWatch(cases, asOf).filter((w) => w.tone === "alert" || w.tone === "warn").slice(0, 4), [cases, asOf]);
  const moving = useMemo(
    () =>
      cases
        .map((c) => ({ c, ...latest(c, asOf) }))
        .sort((a, b) => b.at - a.at || (a.next ?? "9999").localeCompare(b.next ?? "9999"))
        .slice(0, 4),
    [cases, asOf],
  );
  const { meetings } = useMeetings();
  const waiting = cases.filter((c) => !c.imported).length + meetings.filter((m) => !m.caseId).length;

  const open = (id: string) => {
    selectCase(id);
    nav?.(`/app/case/${id}`);
  };
  const name = (user?.name ?? "Adv. Anjali Mishra").replace(/^Adv\.?\s*/, "").split(" ")[0];

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-64 pt-8 sm:px-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-3">
          {EN_WEEKDAYS[weekday(asOf)]}, {fmtShort(asOf)} · <span className="font-deva-sans normal-case tracking-normal">{HI_WEEKDAYS[weekday(asOf)]}</span>
        </p>
        <h1 className="mt-3 font-display text-[clamp(34px,4vw,54px)] leading-[1] tracking-[-0.015em] text-fg">
          {hello}, {name} ji.
        </h1>
        <p className="mt-3 text-[15.5px] text-fg-2">
          {today.length ? `${today.length} peshi today` : "No peshi today"}
          {urgent.length ? ` · ${urgent.length} deadline${urgent.length > 1 ? "s" : ""} need you` : " · every deadline is safe"}
        </p>
      </motion.div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <section className="slab rounded-2xl p-5">
          <h2 className="mb-3 font-display text-[24px] text-fg">Today</h2>
          {today.length === 0 && <p className="py-2 text-[14px] text-fg-3">Nothing listed. Open the date above to see the week.</p>}
          <ul className="divide-y divide-white/[0.06]">
            {today.map(({ c, h }) => (
              <li key={h.id}>
                <button onClick={() => open(c.id)} className="group flex w-full items-center gap-3.5 py-3 text-left">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-[15px]" style={{ fontFamily: LANG[c.clientLang]?.fontVar }}>
                    {LANG[c.clientLang]?.glyph ?? "अ"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] text-fg">{c.title}</span>
                    <span className="block truncate text-[12.5px] text-fg-3">
                      {h.purpose} · client speaks {LANG_LABEL[c.clientLang]}
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-fg-3 transition group-hover:translate-x-0.5 group-hover:text-fg" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="slab rounded-2xl p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-[24px] text-fg">Deadlines</h2>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">computed in code</span>
          </div>
          {urgent.length === 0 && <p className="py-2 text-[14px] text-fg-3">Nothing due soon.</p>}
          <ul className="space-y-2">
            {urgent.map((w) => (
              <li key={w.c.id}>
                <button onClick={() => open(w.c.id)} className="flex w-full items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.015] px-3 py-2.5 text-left transition hover:border-white/15">
                  <span className={cx("shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.08em]", TONE[w.tone])}>{w.label}</span>
                  <span className="min-w-0 flex-1 truncate text-[13.5px] text-fg">{w.c.title}</span>
                  {w.date && <span className="shrink-0 font-mono text-[11.5px] text-fg-3">{fmtShort(w.date, false)}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-4">
        <div className="mb-3 flex items-baseline justify-between px-1">
          <h2 className="font-display text-[24px] text-fg">Cases in motion</h2>
          <Link href="/app/cases" className="text-[12.5px] text-fg-3 hover:text-fg-2">
            All cases →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {moving.map(({ c, line, next }, i) => (
            <motion.button
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease, delay: i * 0.05 }}
              onClick={() => open(c.id)}
              className="slab flex flex-col rounded-2xl p-4 text-left transition hover:border-white/15"
            >
              <span className="truncate text-[15px] text-fg">{c.title}</span>
              <span className="mt-0.5 truncate font-deva-sans text-[12px] text-fg-3">{c.clientNameHi}</span>
              <span className={cx("mt-4 text-[13px]", line.startsWith("Late") ? "text-sindoor" : line.startsWith("Meeting") ? "text-brass" : "text-fg-2")}>{line}</span>
              <span className="mt-1 font-mono text-[11px] text-fg-3">{next ? `Next date ${fmtShort(next, false)}` : "No date yet"}</span>
            </motion.button>
          ))}
        </div>
      </section>

      <section className="mt-4 slab flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <h2 className="font-display text-[24px] text-fg">New client meeting</h2>
          <p className="mt-1 text-[13.5px] text-fg-3">
            Record it on Wispr Notetaker, then bring it in — or paste a transcript.
            {waiting > 0 && (
              <>
                {" "}
                <Link href="/app/cases" className="text-brass hover:text-brass-2">
                  {waiting} waiting in Cases →
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/meetings" className="btn-brass inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px] font-medium">
            <AudioLines className="size-4" /> Import from Wispr Notetaker
          </Link>
          <button onClick={() => setTranscript(true)} className="btn-ghost inline-flex h-11 items-center gap-2 rounded-full px-5 text-[14px]">
            <FileText className="size-4" /> Add a transcript
          </button>
        </div>
      </section>
    </div>
  );
}
