"use client";
import { useMemo, useState } from "react";
import { useMunshi } from "@/lib/store";
import { addDays, EN_WEEKDAYS, fmtShort, HI_WEEKDAYS, weekday } from "@/lib/law/dates";
import { LANG } from "@/lib/i18n/languages";
import { cx } from "@/components/ui/bits";

export function Diary() {
  const cases = useMunshi((s) => s.cases);
  const asOf = useMunshi((s) => s.asOf);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  const [past, setPast] = useState(false);

  const days = useMemo(() => {
    const all = cases.flatMap((c) => c.hearings.map((h) => ({ c, h })));
    const list = all.filter(({ h }) => (past ? h.date < asOf : h.date >= asOf)).sort((a, b) => (past ? b.h.date.localeCompare(a.h.date) : a.h.date.localeCompare(b.h.date)));
    const map = new Map<string, typeof list>();
    for (const x of list) map.set(x.h.date, [...(map.get(x.h.date) ?? []), x]);
    return [...map.entries()];
  }, [cases, asOf, past]);

  const tomorrow = addDays(asOf, 1);

  return (
    <div className="mx-auto max-w-[980px] px-4 pb-32 pt-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(32px,3.6vw,48px)] leading-none text-fg">Diary</h1>
          <p className="mt-2 text-[14px] text-fg-3">
            Every peshi, every client update. Say <span className="text-fg-2">“Kal kitni peshi hai?”</span>
          </p>
        </div>
        <div className="flex rounded-full border border-white/10 p-1">
          {[
            [false, "Upcoming"],
            [true, "Past"],
          ].map(([v, l]) => (
            <button key={String(v)} onClick={() => setPast(v as boolean)} className={cx("rounded-full px-3 py-1 text-[12.5px]", past === v ? "bg-white/10 text-fg" : "text-fg-3")}>
              {l as string}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 space-y-8">
        {days.map(([d, items]) => (
          <section key={d} className="grid gap-4 sm:grid-cols-[150px_1fr]">
            <div className="sm:sticky sm:top-4 sm:self-start">
              <p className={cx("font-display text-[34px] leading-none", d === asOf ? "text-brass" : "text-fg")}>{fmtShort(d, false)}</p>
              <p className="mt-1 text-[12.5px] text-fg-3">
                {d === asOf ? "Today" : d === tomorrow ? "Tomorrow" : EN_WEEKDAYS[weekday(d)]} · <span className="font-deva-sans">{HI_WEEKDAYS[weekday(d)]}</span>
              </p>
            </div>
            <ul className="space-y-2">
              {items.map(({ c, h }) => {
                const note = c.notes.find((n) => n.createdAt >= h.createdAt) ?? null;
                return (
                  <li key={h.id}>
                    <button
                      onClick={() => {
                        selectCase(c.id);
                        nav?.(`/app/case/${c.id}`);
                      }}
                      className="slab flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition hover:border-white/15"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-[16px]" style={{ fontFamily: LANG[c.clientLang]?.fontVar }}>
                        {LANG[c.clientLang]?.glyph}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] text-fg">{c.title}</span>
                        <span className="block truncate text-[12.5px] text-fg-3">
                          {h.purpose} · <span className="font-deva-sans">{h.purposeHi}</span>
                        </span>
                      </span>
                      {note && (
                        <span className={cx("shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10.5px] uppercase", note.status === "played" ? "border-sky/30 text-sky" : note.status === "sent" ? "border-jade/30 text-jade" : "border-white/10 text-fg-3")}>
                          client {note.status}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {days.length === 0 && <p className="text-fg-3">Nothing here yet.</p>}
      </div>
    </div>
  );
}
