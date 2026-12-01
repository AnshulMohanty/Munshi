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
  const urgent = useMemo(() => deadlineWatch(cases, asOf).filter((w) => w.tone === "alert" || w.tone === "warn").slice(0, 6), [cases, asOf]);
  const moving = useMemo(
    () =>
      cases
        .map((c) => ({ c, ...latest(c, asOf) }))
        .filter((x) => x.c.imported)
        .sort((a, b) => b.at - a.at || (a.next ?? "9999").localeCompare(b.next ?? "9999"))
        .slice(0, 6),
    [cases, asOf],
  );
  const { meetings } = useMeetings();
  const waiting = cases.filter((c) => !c.imported).length + meetings.filter((m) => !m.caseId).length;

  const open = (id: string) => {
    selectCase(id);
    nav?.(`/app/case/${id}`);
  };
  const name = (user?.name ?? "Adv. Anjali Mishra").replace(/^Adv\.?\s*/, "").split(" ")[0];

  const waitingLabel = waiting ? `${waiting} meeting${waiting > 1 ? "s" : ""} waiting` : null;

  return (
    <div className="mx-auto flex max-w-[1320px] flex-col px-4 pb-28 pt-6 sm:px-8 lg:h-full lg:min-h-[560px] lg:pb-[92px]">
      {/* greeting + the one thing you start a new matter with */}
      <div className="grid shrink-0 gap-4 lg:grid-cols-[1fr_minmax(420px,500px)] lg:items-stretch">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="flex flex-col justify-end">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-3">
            {EN_WEEKDAYS[weekday(asOf)]}, {fmtShort(asOf)} · <span className="font-deva-sans normal-case tracking-normal">{HI_WEEKDAYS[weekday(asOf)]}</span>
          </p>
          <h1 className="mt-2 font-display text-[clamp(30px,3.4vw,46px)] leading-[1.02] tracking-[-0.015em] text-fg">
            {hello}, {name} ji.
          </h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <Stat tone={today.length ? "brass" : "idle"} text={today.length ? `${today.length} peshi today` : "No peshi today"} />
            <Stat tone={urgent.length ? "alert" : "ok"} text={urgent.length ? `${urgent.length} deadline${urgent.length > 1 ? "s" : ""} need you` : "Every deadline safe"} />
            {waitingLabel && <Stat tone="idle" text={waitingLabel} href="/app/cases" />}
          </div>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.05 }}
          className="relative overflow-hidden rounded-2xl border border-brass/30 bg-gradient-to-br from-brass/[0.10] via-brass/[0.03] to-transparent p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brass/15 text-brass ring-1 ring-brass/30">
              <AudioLines className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[21px] leading-tight text-fg">New client meeting</h2>
              <p className="mt-0.5 text-[13px] text-fg-3">Record it on Wispr Notetaker, then turn it into a case.</p>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link href="/app/meetings" className="btn-brass inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-[13.5px] font-medium">
              <AudioLines className="size-4" /> From Wispr Notetaker
            </Link>
            <button onClick={() => setTranscript(true)} className="btn-ghost inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-[13.5px]">
              <FileText className="size-4" /> Add a transcript
            </button>
          </div>
        </motion.section>
      </div>

      {/* the day, in three columns */}
      <div className="mt-4 grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-3">
        <Panel title="Today's peshi" count={today.length} delay={0.08}>
          {today.length === 0 && <Empty>Nothing listed today. Open the date above to see the week.</Empty>}
          {today.map(({ c, h }) => (
            <Row key={h.id} onClick={() => open(c.id)}>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-[15px] text-fg-2" style={{ fontFamily: LANG[c.clientLang]?.fontVar }}>
                {LANG[c.clientLang]?.glyph ?? "अ"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] text-fg">{c.title}</span>
                <span className="block truncate text-[12.5px] text-fg-3">
                  {h.purpose} · {LANG_LABEL[c.clientLang]}
                </span>
              </span>
            </Row>
          ))}
        </Panel>

        <Panel title="Deadlines" count={urgent.length} note="computed in code" delay={0.12}>
          {urgent.length === 0 && <Empty>Nothing due soon. Every limitation date is safe.</Empty>}
          {urgent.map((w) => (
            <Row key={w.c.id} onClick={() => open(w.c.id)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] text-fg">{w.c.title}</span>
                <span className="mt-1 flex items-center gap-2">
                  <span className={cx("rounded-md border px-1.5 py-px font-mono text-[10.5px] uppercase tracking-[0.06em]", TONE[w.tone])}>{w.label}</span>
                  {w.date && <span className="font-mono text-[11.5px] text-fg-3">{w.kind === "late" ? "was due" : "by"} {fmtShort(w.date, false)}</span>}
                </span>
              </span>
            </Row>
          ))}
        </Panel>

        <Panel title="Cases in motion" link={{ href: "/app/cases", label: "All cases" }} delay={0.16}>
          {moving.map(({ c, line, next }) => (
            <Row key={c.id} onClick={() => open(c.id)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] text-fg">{c.title}</span>
                <span className={cx("block truncate text-[12.5px]", line.startsWith("Late") ? "text-sindoor" : line.startsWith("Meeting") ? "text-brass" : "text-fg-2")}>{line}</span>
              </span>
              <span className="shrink-0 text-right font-mono text-[11px] leading-tight text-fg-3">
                {next ? (
                  <>
                    next
                    <br />
                    <span className="text-fg-2">{fmtShort(next, false)}</span>
                  </>
                ) : (
                  "no date"
                )}
              </span>
            </Row>
          ))}
        </Panel>
      </div>
    </div>
  );
}

function Stat({ text, tone, href }: { text: string; tone: "brass" | "alert" | "ok" | "idle"; href?: string }) {
  const cls = cx(
    "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[13px]",
    tone === "alert" ? "border-sindoor/35 bg-sindoor/[0.08] text-[#ff8a70]" : tone === "brass" ? "border-brass/35 bg-brass/[0.08] text-brass-2" : tone === "ok" ? "border-jade/30 bg-jade/[0.07] text-jade" : "border-white/10 bg-white/[0.03] text-fg-2",
  );
  const dot = <span className={cx("size-1.5 rounded-full", tone === "alert" ? "bg-sindoor" : tone === "brass" ? "bg-brass" : tone === "ok" ? "bg-jade" : "bg-fg-3")} />;
  return href ? (
    <Link href={href} className={cx(cls, "transition hover:border-white/25")}>
      {dot}
      {text} →
    </Link>
  ) : (
    <span className={cls}>
      {dot}
      {text}
    </span>
  );
}

function Panel({
  title,
  count,
  note,
  link,
  delay = 0,
  children,
}: {
  title: string;
  count?: number;
  note?: string;
  link?: { href: string; label: string };
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease, delay }}
      className="slab flex min-h-0 flex-col rounded-2xl"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
        <h2 className="flex items-center gap-2 font-display text-[21px] leading-none text-fg">
          {title}
          {count !== undefined && count > 0 && <span className="rounded-full bg-white/[0.07] px-2 py-0.5 font-sans text-[11.5px] text-fg-2">{count}</span>}
        </h2>
        {note && <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fg-3">{note}</span>}
        {link && (
          <Link href={link.href} className="text-[12.5px] text-fg-3 transition hover:text-fg">
            {link.label} →
          </Link>
        )}
      </header>
      <ul className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-width:thin]">{children}</ul>
    </motion.section>
  );
}

function Row({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button onClick={onClick} className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-white/[0.04]">
        {children}
        <ArrowRight className="size-4 shrink-0 text-fg-3 opacity-0 transition group-hover:translate-x-0.5 group-hover:text-fg group-hover:opacity-100" />
      </button>
    </li>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <li className="px-2.5 py-3 text-[13.5px] leading-relaxed text-fg-3">{children}</li>;
}
