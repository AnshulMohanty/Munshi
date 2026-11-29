"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { limitationFor } from "@/lib/derive";
import { fmtShort } from "@/lib/law/dates";
import { formatINR } from "@/lib/law/hindi";
import { searchKey } from "@/lib/i18n/translit";
import { LANG } from "@/lib/i18n/languages";
import { LANG_LABEL, type CaseFile } from "@/lib/types";
import { cx } from "@/components/ui/bits";

const STAGES = [
  { k: "all", label: "All" },
  { k: "notice", label: "Notice" },
  { k: "complaint", label: "Complaint" },
  { k: "filed", label: "Filed" },
] as const;

function status(c: CaseFile, asOf: string): { label: string; tone: string } {
  if (!c.imported) return { label: "Meeting to import", tone: "text-brass" };
  if (c.stage === "filed") {
    const next = c.hearings.map((h) => h.date).filter((d) => d >= asOf).sort()[0];
    return { label: next ? `Next ${fmtShort(next, false)}` : "Filed", tone: "text-fg-2" };
  }
  const lim = limitationFor(c, asOf);
  if (!c.facts.noticeSentDate.value && lim.noticeDeadline) return { label: `Notice by ${fmtShort(lim.noticeDeadline, false)}`, tone: "text-saffron" };
  const v = lim.verdict;
  if (v.state === "late") return { label: `Late · ${v.days}d`, tone: "text-sindoor" };
  if (v.state === "on_time") return { label: `${v.days}d to file`, tone: v.days <= 5 ? "text-saffron" : "text-jade" };
  if (v.state === "premature") return { label: "Premature", tone: "text-saffron" };
  return { label: "Needs facts", tone: "text-fg-3" };
}

export function Cases() {
  const cases = useMunshi((s) => s.cases);
  const asOf = useMunshi((s) => s.asOf);
  const selectCase = useMunshi((s) => s.selectCase);
  const nav = useMunshi((s) => s.nav);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<(typeof STAGES)[number]["k"]>("all");

  const rows = useMemo(() => {
    const k = searchKey(q);
    return cases
      .filter((c) => stage === "all" || c.stage === stage)
      .filter((c) => !k || searchKey(`${c.title} ${c.clientName} ${c.clientNameHi} ${c.aliases.join(" ")} ${c.facts.accusedName.value ?? ""} ${c.facts.chequeNo.value ?? ""}`).includes(k));
  }, [cases, q, stage]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-64 pt-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[clamp(32px,3.6vw,48px)] leading-none text-fg">Cases</h1>
          <p className="mt-2 text-[14px] text-fg-3">{cases.length} matters in this chamber · Section 138 NI Act</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 focus-within:border-white/25">
            <Search className="size-4 text-fg-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Name, cheque no. — Gupta or गुप्ता"
              className="w-[220px] bg-transparent text-[13.5px] text-fg outline-none placeholder:text-fg-3"
            />
          </label>
          <div className="flex rounded-full border border-white/10 p-1">
            {STAGES.map((s) => (
              <button key={s.k} onClick={() => setStage(s.k)} className={cx("rounded-full px-3 py-1 text-[12.5px]", stage === s.k ? "bg-white/10 text-fg" : "text-fg-3")}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07]">
        <table className="w-full text-left text-[13.5px]">
          <thead className="bg-white/[0.02] font-mono text-[10.5px] uppercase tracking-[0.12em] text-fg-3">
            <tr>
              <th className="px-4 py-3 font-normal">Matter</th>
              <th className="hidden px-4 py-3 font-normal md:table-cell">Client language</th>
              <th className="hidden px-4 py-3 font-normal sm:table-cell">Cheque</th>
              <th className="px-4 py-3 font-normal">Stage</th>
              <th className="px-4 py-3 font-normal">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {rows.map((c) => {
              const st = status(c, asOf);
              const amt = c.facts.amount.value ?? c.extracted?.amount?.value;
              return (
                <tr
                  key={c.id}
                  onClick={() => {
                    selectCase(c.id);
                    nav?.(`/app/case/${c.id}`);
                  }}
                  className="cursor-pointer transition hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3.5">
                    <p className="text-fg">{c.title}</p>
                    <p className="font-deva-sans text-[12px] text-fg-3">{c.clientNameHi}</p>
                  </td>
                  <td className="hidden px-4 py-3.5 text-fg-2 md:table-cell">
                    <span className="mr-2 text-[15px]" style={{ fontFamily: LANG[c.clientLang]?.fontVar }}>
                      {LANG[c.clientLang]?.glyph}
                    </span>
                    {LANG_LABEL[c.clientLang]}
                  </td>
                  <td className="hidden px-4 py-3.5 font-mono text-[12.5px] text-fg-2 sm:table-cell">{amt ? `₹${formatINR(Number(amt))}` : "—"}</td>
                  <td className="px-4 py-3.5 capitalize text-fg-2">{c.stage}</td>
                  <td className={cx("px-4 py-3.5 font-mono text-[12px]", st.tone)}>{st.label}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="px-4 py-10 text-center text-fg-3">No case matches “{q}”.</p>}
      </div>
    </div>
  );
}
