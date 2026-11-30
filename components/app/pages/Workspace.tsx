"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useMunshi } from "@/lib/store";
import { limitationFor } from "@/lib/derive";
import { CasePanel } from "@/components/case/CasePanel";
import { GuardianPanel } from "@/components/deadline/GuardianPanel";
import { DocumentStage } from "@/components/doc/DocumentStage";
import { cx } from "@/components/ui/bits";

/** One case: the file on the left, the court paper on the right, the voice bar below. */
export function Workspace({ id }: { id: string }) {
  const c = useMunshi((s) => s.cases.find((x) => x.id === id));
  const activeId = useMunshi((s) => s.activeId);
  const selectCase = useMunshi((s) => s.selectCase);
  const asOf = useMunshi((s) => s.asOf);
  const [tab, setTab] = useState<"file" | "deadline">("file");

  useEffect(() => {
    if (c && activeId !== id) selectCase(id);
  }, [c, id, activeId, selectCase]);

  if (!c) {
    return (
      <div className="grid h-full place-items-center px-6 text-center">
        <div>
          <p className="font-display text-[30px] text-fg">This case isn&apos;t in your chamber.</p>
          <Link href="/app/cases" className="mt-4 inline-block text-brass hover:text-brass-2">
            Back to cases →
          </Link>
        </div>
      </div>
    );
  }
  if (activeId !== id) return null;

  const v = c.imported ? limitationFor(c, asOf).verdict.state : null;
  const dot = v === "late" || v === "blocked" ? "bg-sindoor" : v === "premature" ? "bg-saffron" : v === "on_time" ? "bg-jade" : "bg-white/25";

  return (
    <div className="grid h-full min-h-0 gap-3 px-3 pb-3 pt-3 sm:px-4 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]">
      <div className="flex min-h-[520px] flex-col gap-2 lg:min-h-0">
        <div className="flex shrink-0 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
          {(
            [
              ["file", "Case file"],
              ["deadline", "Deadline"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={cx("flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-[13px] transition", tab === k ? "bg-white/[0.07] text-fg" : "text-fg-3 hover:text-fg-2")}
            >
              {label}
              {k === "deadline" && <span className={cx("size-1.5 rounded-full", dot)} />}
            </button>
          ))}
        </div>
        <div className="flex min-h-0 flex-1 flex-col [&>aside]:flex-1 [&>aside]:pb-48">{tab === "file" ? <CasePanel /> : <GuardianPanel />}</div>
      </div>
      <DocumentStage />
    </div>
  );
}
