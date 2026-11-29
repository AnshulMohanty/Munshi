"use client";
import { limitationFor } from "../derive";
import { diffDays, type ISODate } from "../law/dates";
import type { CaseFile } from "../types";

export interface Watch {
  c: CaseFile;
  kind: "late" | "notice" | "file" | "premature" | "missing";
  days: number;
  date: ISODate | null;
  label: string;
  tone: "alert" | "warn" | "ok" | "idle";
}

/** One line per open case: what is due, and how urgent it is. */
export function deadlineWatch(cases: CaseFile[], asOf: ISODate): Watch[] {
  const out: Watch[] = [];
  for (const c of cases) {
    if (c.stage === "filed" || !c.imported) continue;
    const lim = limitationFor(c, asOf);
    if (!c.facts.noticeSentDate.value && lim.noticeDeadline) {
      const d = diffDays(asOf, lim.noticeDeadline);
      out.push({ c, kind: "notice", days: d, date: lim.noticeDeadline, label: d < 0 ? "Notice window closed" : `Send notice · ${d} day${d === 1 ? "" : "s"}`, tone: d < 0 ? "alert" : d <= 5 ? "warn" : "ok" });
      continue;
    }
    const v = lim.verdict;
    if (v.state === "late") out.push({ c, kind: "late", days: -v.days, date: lim.effectiveLastDate, label: `Late · ${v.days} day${v.days === 1 ? "" : "s"}`, tone: "alert" });
    else if (v.state === "on_time") out.push({ c, kind: "file", days: v.days, date: lim.effectiveLastDate, label: v.days === 0 ? "File today" : `File within ${v.days} day${v.days === 1 ? "" : "s"}`, tone: v.days <= 5 ? "warn" : "ok" });
    else if (v.state === "premature") out.push({ c, kind: "premature", days: lim.causeOfAction ? diffDays(asOf, lim.causeOfAction) : 0, date: lim.causeOfAction, label: "Too early to file", tone: "idle" });
    else if (v.state === "incomplete") out.push({ c, kind: "missing", days: 999, date: null, label: lim.missing[0] ? "Needs a date" : "Needs facts", tone: "idle" });
  }
  const rank = { late: 0, notice: 1, file: 1, premature: 2, missing: 3 } as const;
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || a.days - b.days);
}
