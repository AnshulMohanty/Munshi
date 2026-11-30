import "server-only";
import { limitationFor } from "../derive";
import { diffDays, type ISODate } from "../law/dates";
import type { CaseFile } from "../types";

/** Server copy of the dashboard's deadline watch (open cases, most urgent first). */
export function deadlineWatchServer(cases: CaseFile[], asOf: ISODate): { c: CaseFile; label: string; rank: number }[] {
  const out: { c: CaseFile; label: string; rank: number }[] = [];
  for (const c of cases) {
    if (c.stage === "filed" || !c.imported) continue;
    const lim = limitationFor(c, asOf);
    if (!c.facts.noticeSentDate.value && lim.noticeDeadline) {
      const d = diffDays(asOf, lim.noticeDeadline);
      if (d <= 10) out.push({ c, label: d < 0 ? "notice window closed" : `send notice in ${d} days`, rank: d });
      continue;
    }
    const v = lim.verdict;
    if (v.state === "late") out.push({ c, label: `LATE by ${v.days} days`, rank: -100 - v.days });
    else if (v.state === "on_time" && v.days <= 10) out.push({ c, label: `file within ${v.days} days`, rank: v.days });
  }
  return out.sort((a, b) => a.rank - b.rank);
}
