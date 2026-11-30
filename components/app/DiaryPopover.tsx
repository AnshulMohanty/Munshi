"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarClock, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { addDays, EN_WEEKDAYS, fmtLong, fmtShort, HI_WEEKDAYS, weekday } from "@/lib/law/dates";
import { DEFAULT_AS_OF } from "@/lib/seed";
import { LANG } from "@/lib/i18n/languages";
import { cx } from "@/components/ui/bits";

/** The date pill opens the diary: today's peshi, the coming week, and recent client updates. */
export function DiaryPopover() {
  const asOf = useMunshi((s) => s.asOf);
  const setAsOf = useMunshi((s) => s.setAsOf);
  const cases = useMunshi((s) => s.cases);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = addDays(asOf, i);
        return { d, items: cases.flatMap((c) => c.hearings.filter((h) => h.date === d).map((h) => ({ c, h }))) };
      }).filter((x) => x.items.length),
    [cases, asOf],
  );
  const updates = useMemo(
    () =>
      cases
        .flatMap((c) => c.notes.filter((n) => n.status !== "draft").map((n) => ({ c, n })))
        .sort((a, b) => b.n.createdAt - a.n.createdAt)
        .slice(0, 3),
    [cases],
  );

  const go = (id: string) => {
    selectCase(id);
    nav?.(`/app/case/${id}`);
    setOpen(false);
  };

  return (
    <div
      ref={ref}
      className="relative hidden sm:block"
      onMouseEnter={() => {
        if (hoverT.current) clearTimeout(hoverT.current);
        hoverT.current = setTimeout(() => setOpen(true), 180);
      }}
      onMouseLeave={() => {
        if (hoverT.current) clearTimeout(hoverT.current);
        hoverT.current = setTimeout(() => setOpen(false), 260);
      }}
    >
      <button
        onClick={() => setOpen((o) => !o)}
        className={cx(
          "flex h-9 items-center gap-2 rounded-full border px-3 text-[12px] transition",
          open ? "border-brass/40 bg-white/[0.06] text-fg" : "border-white/10 bg-white/[0.03] text-fg-2 hover:border-white/20",
        )}
        aria-expanded={open}
        title="Diary"
      >
        <CalendarClock className="size-3.5 text-brass" />
        <span className="whitespace-nowrap">{fmtLong(asOf)}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="tray absolute right-0 top-11 z-50 w-[400px] rounded-2xl p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="eyebrow">Diary · today</p>
                <p className="mt-1 font-display text-[22px] leading-tight text-fg">
                  {EN_WEEKDAYS[weekday(asOf)]}, {fmtShort(asOf)}
                </p>
                <p className="font-deva-sans text-[12px] text-fg-3">{HI_WEEKDAYS[weekday(asOf)]}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setAsOf(addDays(asOf, -1))} className="grid size-8 place-items-center rounded-full text-fg-2 hover:bg-white/[0.07]" aria-label="Previous day">
                  <ChevronLeft className="size-4" />
                </button>
                <button onClick={() => setAsOf(addDays(asOf, 1))} className="grid size-8 place-items-center rounded-full text-fg-2 hover:bg-white/[0.07]" aria-label="Next day">
                  <ChevronRight className="size-4" />
                </button>
                {asOf !== DEFAULT_AS_OF && (
                  <button onClick={() => setAsOf(DEFAULT_AS_OF)} className="grid size-8 place-items-center rounded-full text-fg-2 hover:bg-white/[0.07]" aria-label="Back to the demo date" title="Back to 7 Dec">
                    <RotateCcw className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 max-h-[52vh] space-y-3 overflow-y-auto pr-1">
              {days.length === 0 && <p className="text-[13px] text-fg-3">No peshi in the next seven days.</p>}
              {days.map(({ d, items }) => (
                <div key={d}>
                  <p className={cx("mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em]", d === asOf ? "text-brass" : "text-fg-3")}>
                    {d === asOf ? "Today" : d === addDays(asOf, 1) ? "Tomorrow" : `${EN_WEEKDAYS[weekday(d)].slice(0, 3)} ${fmtShort(d, false)}`}
                  </p>
                  <ul className="space-y-1">
                    {items.map(({ c, h }) => (
                      <li key={h.id}>
                        <button onClick={() => go(c.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/[0.05]">
                          <span className="w-5 text-center text-[13px] text-fg-2" style={{ fontFamily: LANG[c.clientLang]?.fontVar }}>
                            {LANG[c.clientLang]?.glyph}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{c.title}</span>
                          <span className="shrink-0 text-[11.5px] text-fg-3">{h.purpose}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {updates.length > 0 && (
                <div className="border-t border-white/[0.07] pt-3">
                  <p className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">Client updates</p>
                  {updates.map(({ c, n }) => (
                    <button key={n.id} onClick={() => go(c.id)} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-white/[0.05]">
                      <span className="truncate text-fg-2">{c.clientName}</span>
                      <span className={cx("shrink-0 font-mono text-[10.5px] uppercase", n.status === "played" ? "text-sky" : "text-jade")}>{n.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
