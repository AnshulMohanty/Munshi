"use client";
import { useMemo } from "react";
import { motion } from "motion/react";
import { AlertTriangle, Check, CircleDashed, X } from "lucide-react";
import { useActiveCase, useMunshi } from "@/lib/store";
import { limitationFor } from "@/lib/derive";
import { cmp, diffDays, EN_MONTHS_SHORT, EN_WEEKDAYS, fmtShort, weekday } from "@/lib/law/dates";
import type { Check as CheckT, TimelineNode } from "@/lib/law/limitation";
import { LANG_LABEL } from "@/lib/types";
import { cx } from "../ui/bits";

interface StampView {
  cls: "" | "ok" | "warn" | "idle";
  hi: string;
  en: string;
  headline: string;
  sub: string;
}

export function GuardianPanel() {
  const c = useActiveCase();
  const asOf = useMunshi((s) => s.asOf);
  const lim = useMemo(() => limitationFor(c, asOf), [c, asOf]);

  const stamp: StampView = useMemo(() => {
    const v = lim.verdict;
    if (!c.imported) {
      return { cls: "idle", hi: "प्रतीक्षा", en: "Awaiting facts", headline: "Waiting for the meeting", sub: "Import the client meeting and Munshi will compute every limitation date." };
    }
    if (c.filedOn) {
      return { cls: "ok", hi: "दाखिल", en: `Filed ${fmtShort(c.filedOn, false)}`, headline: "Filed in time", sub: `Filed on ${fmtShort(c.filedOn)}; the last date was ${fmtShort(lim.effectiveLastDate!)}.` };
    }
    if (!c.facts.noticeSentDate.value && lim.noticeDeadline) {
      const d = diffDays(asOf, lim.noticeDeadline);
      return d >= 0
        ? { cls: "warn", hi: "नोटिस बाकी", en: `Notice due · ${d} days`, headline: `Send notice within ${d} days`, sub: `Demand notice must go out by ${fmtShort(lim.noticeDeadline)} (30 days from the bank memo).` }
        : { cls: "", hi: "नोटिस विलंबित", en: "Notice deadline missed", headline: "Notice window has closed", sub: "Re-present the cheque within validity and issue a fresh notice." };
    }
    switch (v.state) {
      case "late":
        return { cls: "", hi: "विलंब", en: `Late · ${v.days} day${v.days === 1 ? "" : "s"}`, headline: v.headline, sub: v.sub };
      case "on_time":
        return { cls: v.days <= 3 ? "warn" : "ok", hi: "समय सीमा में", en: v.days === 0 ? "Last day" : `${v.days} days left`, headline: v.headline, sub: v.sub };
      case "premature":
        return { cls: "warn", hi: "समय पूर्व", en: "Premature", headline: v.headline, sub: v.sub };
      case "blocked":
        return { cls: "", hi: "अग्राह्य", en: "Not maintainable", headline: v.headline, sub: v.sub };
      default:
        return { cls: "idle", hi: "अपूर्ण", en: "Needs a date", headline: v.headline, sub: v.sub };
    }
  }, [lim, c, asOf]);

  const cases = useMunshi((s) => s.cases);
  const upcoming = useMemo(
    () =>
      cases
        .flatMap((x) => x.hearings.map((h) => ({ c: x, h })))
        .filter(({ h }) => cmp(h.date, asOf) >= 0)
        .sort((a, b) => a.h.date.localeCompare(b.h.date)),
    [cases, asOf],
  );
  const selectCase = useMunshi((s) => s.selectCase);

  return (
    <aside className="slab no-print flex min-h-[520px] flex-col overflow-hidden rounded-2xl lg:min-h-0">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div>
          <div className="eyebrow">Deadline guardian</div>
          <div className="mt-1 text-[12px] text-fg-3">S.138 · S.142 NI Act · computed in code</div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* verdict */}
        <div className="relative px-5 pb-5 pt-6">
          <div className="flex items-start gap-4">
            <motion.div
              key={`${c.id}-${stamp.hi}-${stamp.en}`}
              initial={{ scale: 1.9, rotate: -16, opacity: 0 }}
              animate={{ scale: 1, rotate: -7, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 18, mass: 0.9 }}
              className="shrink-0"
            >
              <div className={cx("stamp", stamp.cls)}>
                <span className="font-deva text-[22px] font-bold leading-tight tracking-normal">{stamp.hi}</span>
                <span className="mt-0.5 font-mono text-[9.5px] font-semibold tracking-[0.14em]">{stamp.en}</span>
              </div>
            </motion.div>
            <div className="min-w-0 pt-1">
              <motion.h2
                key={stamp.headline}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="font-display text-[26px] leading-[1.05] tracking-tight text-fg"
              >
                {stamp.headline}
              </motion.h2>
            </div>
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-fg-2">{stamp.sub}</p>

          {lim.effectiveLastDate && c.imported && (
            <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
              <KeyDate label="Last date to file" date={lim.effectiveLastDate} tone={stamp.cls === "" ? "alert" : "plain"} />
              <KeyDate label={c.filedOn ? "Filed on" : "Filing on"} date={c.filedOn ?? asOf} tone="brass" />
            </div>
          )}
        </div>

        {/* timeline */}
        <div className="border-t border-line px-5 py-5">
          <div className="eyebrow mb-4">Timeline</div>
          <Timeline
            nodes={c.filedOn ? lim.timeline.map((n) => (n.kind === "today" ? { ...n, label: "Filed" } : n)) : lim.timeline}
            dim={!c.imported}
          />
        </div>

        {/* checks */}
        <div className="border-t border-line px-5 py-5">
          <div className="eyebrow mb-3">Statutory checks</div>
          <ul className="space-y-2.5">
            {lim.checks.map((ch) => (
              <CheckRow key={ch.id} ch={ch} dim={!c.imported} />
            ))}
          </ul>
        </div>

        {/* diary */}
        <div className="border-t border-line px-5 py-5">
          <div className="eyebrow mb-3">Peshi diary</div>
          {upcoming.length === 0 && <p className="text-[12.5px] text-fg-3">No hearings ahead.</p>}
          <ul className="space-y-1.5">
            {upcoming.map(({ c: x, h }) => {
              const [, m, d] = h.date.split("-").map(Number);
              const today = h.date === asOf;
              return (
                <motion.li key={h.id} layout initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                  <button
                    onClick={() => {
                      selectCase(x.id);
                      useMunshi.getState().nav?.(`/app/case/${x.id}`);
                    }}
                    className={cx(
                      "flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition",
                      today ? "border-brass/40 bg-brass/10" : "border-line hover:border-line-2 hover:bg-white/[0.02]",
                    )}
                  >
                    <span className="grid w-10 shrink-0 text-center leading-none">
                      <span className="tnum font-display text-[22px] text-fg">{d}</span>
                      <span className="mt-0.5 font-mono text-[9.5px] uppercase tracking-wider text-fg-3">{EN_MONTHS_SHORT[m - 1]}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium text-fg">{x.title}</span>
                      <span className="block truncate text-[11.5px] text-fg-3">
                        {h.purpose} · {EN_WEEKDAYS[weekday(h.date)].slice(0, 3)} · {LANG_LABEL[x.clientLang]} client
                      </span>
                    </span>
                    {today && <span className="font-mono text-[9.5px] uppercase tracking-wider text-brass">Today</span>}
                  </button>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
}

function KeyDate({ label, date, tone }: { label: string; date: string; tone: "alert" | "brass" | "plain" }) {
  return (
    <div className="bg-slab px-3 py-2.5">
      <div className="text-[11px] text-fg-3">{label}</div>
      <div className={cx("tnum mt-0.5 font-display text-[20px] leading-tight", tone === "alert" ? "text-sindoor" : tone === "brass" ? "text-brass" : "text-fg")}>
        {fmtShort(date)}
      </div>
      <div className="text-[11px] text-fg-3">{EN_WEEKDAYS[weekday(date)]}</div>
    </div>
  );
}

function Timeline({ nodes, dim }: { nodes: TimelineNode[]; dim: boolean }) {
  const todayIdx = nodes.findIndex((n) => n.kind === "today");
  const progress = nodes.length > 1 ? todayIdx / (nodes.length - 1) : 0;
  return (
    <ol className={cx("relative", dim && "opacity-40")}>
      <span className="absolute bottom-2 left-[5px] top-2 w-px bg-white/10" />
      <motion.span
        className="absolute left-[5px] top-2 w-px origin-top bg-gradient-to-b from-fg-3 to-brass"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ height: `calc(${progress * 100}% - 8px)` }}
      />
      {nodes.map((n, i) => (
        <motion.li
          key={n.id}
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.05 * i, duration: 0.4 }}
          className={cx("relative grid grid-cols-[18px_1fr_auto] items-start gap-2.5", n.kind === "today" ? "py-2.5" : "py-[7px]")}
        >
          <NodeDot n={n} />
          <div className="min-w-0">
            <div
              className={cx(
                "text-[12.5px] leading-tight",
                n.kind === "today" ? "font-semibold text-brass" : n.status === "missed" ? "font-medium text-sindoor" : n.date ? "text-fg" : "text-fg-3",
              )}
            >
              {n.label}
            </div>
            {n.note && n.kind !== "today" && <div className="mt-0.5 text-[11px] text-fg-3">{n.note}</div>}
          </div>
          <div className={cx("tnum pt-px font-mono text-[11.5px]", n.status === "missed" ? "text-sindoor" : n.kind === "today" ? "text-brass" : "text-fg-2")}>
            {n.date ? fmtShort(n.date, false) : "—"}
          </div>
        </motion.li>
      ))}
    </ol>
  );
}

function NodeDot({ n }: { n: TimelineNode }) {
  if (n.kind === "today") return <span className="mt-0.5 size-[11px] rounded-full border-2 border-brass bg-desk pulse-ring" />;
  if (n.status === "missed") return <span className="mt-0.5 size-[11px] rounded-full bg-sindoor shadow-[0_0_12px_rgb(255_91_58/0.9)]" />;
  if (n.kind === "deadline" && n.status === "ok") return <span className="mt-0.5 size-[11px] rounded-full border-2 border-jade bg-desk" />;
  if (!n.date || n.status === "pending") return <span className="mt-0.5 size-[11px] rounded-full border border-dashed border-fg-3 bg-desk" />;
  return <span className="mt-0.5 size-[11px] rounded-full border border-fg-3 bg-fg-2" />;
}

function CheckRow({ ch, dim }: { ch: CheckT; dim: boolean }) {
  const icon =
    ch.status === "ok" ? <Check className="size-3.5 text-jade" /> :
    ch.status === "fail" ? <X className="size-3.5 text-sindoor" /> :
    ch.status === "warn" ? <AlertTriangle className="size-3.5 text-saffron" /> :
    <CircleDashed className="size-3.5 text-fg-3" />;
  return (
    <li className={cx("grid grid-cols-[18px_1fr] gap-2", dim && "opacity-40")}>
      <span className="pt-0.5">{icon}</span>
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12.5px] text-fg">{ch.label}</span>
          <span className="shrink-0 font-mono text-[9.5px] text-fg-3">{ch.rule.split(" · ")[0]}</span>
        </div>
        <div className="mt-0.5 text-[11.5px] leading-relaxed text-fg-3">{ch.detail}</div>
      </div>
    </li>
  );
}
