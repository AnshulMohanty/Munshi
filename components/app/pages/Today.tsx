"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, AudioLines, CalendarDays, Gavel, MessageCircle } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { addDays, EN_WEEKDAYS, fmtShort, HI_WEEKDAYS, weekday } from "@/lib/law/dates";
import { deadlineWatch } from "@/lib/client/deadlines";
import { LANG } from "@/lib/i18n/languages";
import { LANG_LABEL } from "@/lib/types";
import { useMeetings, importMeeting } from "@/lib/client/meetings";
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

export function Today() {
  const cases = useMunshi((s) => s.cases);
  const asOf = useMunshi((s) => s.asOf);
  const user = useMunshi((s) => s.user);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  // rendered only in the browser (after the chamber opens), so the clock is safe to read here
  const [hello] = useState(greetingWord);

  const today = useMemo(() => cases.flatMap((c) => c.hearings.filter((h) => h.date === asOf).map((h) => ({ c, h }))), [cases, asOf]);
  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = addDays(asOf, i);
        return { d, items: cases.flatMap((c) => c.hearings.filter((h) => h.date === d).map((h) => ({ c, h }))) };
      }),
    [cases, asOf],
  );
  const watch = useMemo(() => deadlineWatch(cases, asOf), [cases, asOf]);
  const urgent = watch.filter((w) => w.tone === "alert" || w.tone === "warn");
  const waiting = cases.filter((c) => !c.imported);
  const { meetings } = useMeetings();
  const fresh = meetings.filter((m) => !m.caseId).slice(0, 3);
  const [importing, setImporting] = useState<string | null>(null);

  const open = (id: string) => {
    selectCase(id);
    nav?.(`/app/case/${id}`);
  };
  const name = (user?.name ?? "Adv. Anjali Mishra").replace(/^Adv\.?\s*/, "").split(" ")[0];

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-64 pt-8 sm:px-8">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-3">
          {EN_WEEKDAYS[weekday(asOf)]}, {fmtShort(asOf)} · <span className="font-deva-sans normal-case tracking-normal">{HI_WEEKDAYS[weekday(asOf)]}</span>
        </p>
        <h1 className="mt-3 font-display text-[clamp(34px,4vw,56px)] leading-[1] tracking-[-0.015em] text-fg">
          {hello}, {name} ji.
        </h1>
        <p className="mt-3 max-w-[640px] text-[15.5px] leading-relaxed text-fg-2">
          {today.length ? `${today.length} peshi today` : "No peshi today"}
          {urgent.length ? `, ${urgent.length} deadline${urgent.length > 1 ? "s" : ""} need you` : ""}
          {waiting.length ? `, and ${waiting.length} meeting${waiting.length > 1 ? "s" : ""} waiting to become a case` : ""}. Just say what you need.
        </p>
      </motion.div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: "Peshi today", v: today.length, icon: Gavel },
          { k: "This week", v: week.reduce((n, d) => n + d.items.length, 0), icon: CalendarDays },
          { k: "Deadlines to act on", v: urgent.length, icon: ArrowRight, hot: urgent.some((u) => u.tone === "alert") },
          { k: "Open cases", v: cases.length, icon: AudioLines },
        ].map((s, i) => (
          <motion.div
            key={s.k}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease, delay: 0.06 * i }}
            className="slab rounded-2xl p-4"
          >
            <div className="flex items-center justify-between">
              <span className="eyebrow">{s.k}</span>
              <s.icon className={cx("size-4", s.hot ? "text-sindoor" : "text-fg-3")} strokeWidth={1.7} />
            </div>
            <p className={cx("mt-3 font-display text-[40px] leading-none tnum", s.hot ? "text-sindoor" : "text-fg")}>{s.v}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        {/* today's peshi */}
        <section className="slab rounded-2xl p-5">
          <header className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-[24px] text-fg">Today&apos;s peshi</h2>
            <Link href="/app/diary" className="text-[12.5px] text-fg-3 hover:text-fg-2">
              Diary →
            </Link>
          </header>
          {today.length === 0 && <p className="text-[14px] text-fg-3">Nothing listed for today.</p>}
          <ul className="divide-y divide-white/[0.06]">
            {today.map(({ c, h }) => (
              <li key={h.id}>
                <button onClick={() => open(c.id)} className="group flex w-full items-center gap-4 py-3 text-left">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-[15px]" style={{ fontFamily: LANG[c.clientLang]?.fontVar }}>
                    {LANG[c.clientLang]?.glyph ?? "अ"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] text-fg">{c.title}</span>
                    <span className="block truncate text-[12.5px] text-fg-3">
                      {h.purpose} · <span className="font-deva-sans">{h.purposeHi}</span> · client speaks {LANG_LABEL[c.clientLang]}
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-fg-3 transition group-hover:translate-x-0.5 group-hover:text-fg" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-[12.5px] text-fg-3">
            After a hearing, say <span className="text-fg-2">“Gupta case, agli tareekh 14 January, gawahi”</span> — the diary updates and the client gets a voice note.
          </p>
        </section>

        {/* deadline watch */}
        <section className="slab rounded-2xl p-5">
          <header className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-[24px] text-fg">Deadline watch</h2>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-fg-3">computed in code</span>
          </header>
          {watch.length === 0 && <p className="text-[14px] text-fg-3">Every open case is on time.</p>}
          <ul className="space-y-2">
            {watch.slice(0, 7).map((w) => (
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

      {/* meetings */}
      <section className="mt-4 slab rounded-2xl p-5">
        <header className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-[24px] text-fg">From Wispr Notetaker</h2>
          <Link href="/app/meetings" className="text-[12.5px] text-fg-3 hover:text-fg-2">
            All meetings →
          </Link>
        </header>
        <div className="grid gap-3 md:grid-cols-3">
          {waiting.map((c) => (
            <button key={c.id} onClick={() => open(c.id)} className="rounded-xl border border-brass/30 bg-brass/[0.06] p-4 text-left transition hover:border-brass/60">
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-brass">
                <span className="size-1.5 animate-pulse rounded-full bg-brass" /> Ready to import
              </p>
              <p className="mt-2 text-[15px] text-fg">{c.meetingTitle || c.title}</p>
              <p className="mt-1 text-[12.5px] text-fg-3">{c.meetingWhen}</p>
            </button>
          ))}
          {fresh.map((m) => (
            <div key={m.id} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="text-[11px] uppercase tracking-[0.12em] text-fg-3">{m.source === "wispr" ? "Wispr Notetaker" : "Sample meeting"}</p>
              <p className="mt-2 text-[15px] text-fg">{m.title}</p>
              <p className="mt-1 line-clamp-2 text-[12.5px] text-fg-3">{m.preview}</p>
              <button
                disabled={!!importing}
                onClick={async () => {
                  setImporting(m.id);
                  const id = await importMeeting(m.id);
                  setImporting(null);
                  if (id) open(id);
                }}
                className="btn-ghost mt-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px]"
              >
                {importing === m.id ? "Reading the meeting…" : "Make a case"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* week */}
      <section className="mt-4 slab rounded-2xl p-5">
        <h2 className="mb-4 font-display text-[24px] text-fg">This week</h2>
        <div className="grid grid-cols-7 gap-2">
          {week.map(({ d, items }) => (
            <div key={d} className={cx("min-h-[120px] rounded-xl border p-2.5", d === asOf ? "border-brass/40 bg-brass/[0.05]" : "border-white/[0.06]")}>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-fg-3">{EN_WEEKDAYS[weekday(d)].slice(0, 3)}</p>
              <p className="font-display text-[22px] text-fg">{Number(d.slice(8))}</p>
              <div className="mt-1.5 space-y-1">
                {items.slice(0, 3).map(({ c, h }) => (
                  <button key={h.id} onClick={() => open(c.id)} className="block w-full truncate rounded-md bg-white/[0.05] px-1.5 py-1 text-left text-[11px] text-fg-2 hover:bg-white/10">
                    {c.clientName.split(" ").slice(-1)[0]} · {h.purpose}
                  </button>
                ))}
                {items.length > 3 && <p className="text-[10.5px] text-fg-3">+{items.length - 3} more</p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-6 flex items-center gap-2 text-[12.5px] text-fg-3">
        <MessageCircle className="size-3.5" /> Try: “Aaj kitni peshi hai?” · “Sharma case kholo” · “Gupta ka 138 ka complaint bana do”
      </p>
    </div>
  );
}
