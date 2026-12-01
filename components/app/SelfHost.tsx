"use client";
import { useState } from "react";
import { Check, Copy, Server } from "lucide-react";
import { cx } from "@/components/ui/bits";

export const REPO_URL = "https://github.com/AnshulMohanty/Munshi";

const STEPS = [
  { title: "Get the code", cmd: `git clone ${REPO_URL}.git && cd Munshi`, note: null },
  {
    title: "Add your keys (optional)",
    cmd: "cp .env.example .env",
    note: "Open .env and paste only the keys you have: ANTHROPIC_API_KEY, SARVAM_API_KEY, WHATSAPP_TOKEN…",
  },
  { title: "Start Munshi", cmd: "docker compose up --build", note: "Open localhost:3000. Postgres, search and Wispr sign-in come with it." },
] as const;

function CopyLine({ cmd, dense }: { cmd: string; dense?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className={cx("group flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/40 pl-3 pr-1", dense ? "h-8" : "h-9")}>
      <span className="select-none font-mono text-[11px] text-brass/70">$</span>
      <code className={cx("min-w-0 flex-1 truncate font-mono text-fg", dense ? "text-[11px]" : "text-[12px]")} title={cmd}>
        {cmd}
      </code>
      <button
        onClick={() => {
          void navigator.clipboard?.writeText(cmd).then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1400);
          });
        }}
        className="grid size-7 shrink-0 place-items-center rounded-md text-fg-3 transition hover:bg-white/[0.08] hover:text-fg"
        aria-label={`Copy: ${cmd}`}
      >
        {done ? <Check className="size-3.5 text-jade" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}

/** Three steps to run your own Munshi: where the code is, where the keys go, how to start it. */
export function SelfHostSteps({ dense = false }: { dense?: boolean }) {
  return (
    <ol className={cx("space-y-3", dense && "space-y-2.5")}>
      {STEPS.map((s, i) => (
        <li key={s.title} className="flex gap-3">
          <span
            className={cx(
              "grid shrink-0 place-items-center rounded-full border border-brass/40 font-mono text-brass",
              dense ? "mt-0.5 size-5 text-[10px]" : "mt-0.5 size-6 text-[11px]",
            )}
          >
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className={cx("text-fg", dense ? "text-[12.5px]" : "text-[13.5px]")}>{s.title}</p>
            <div className="mt-1.5">
              <CopyLine cmd={s.cmd} dense={dense} />
            </div>
            {s.note && <p className={cx("mt-1.5 leading-snug text-fg-3", dense ? "text-[11.5px]" : "text-[12.5px]")}>{s.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A clear "this part runs on your own copy" card, used where the public demo can't do something. */
export function SelfHostCard({ title, why, children }: { title: string; why: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-brass/25 bg-gradient-to-b from-brass/[0.06] to-transparent p-4 sm:p-5">
      <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-brass">
        <Server className="size-3.5" /> Runs on your own copy
      </p>
      <p className="mt-2 font-display text-[20px] leading-tight text-fg">{title}</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-fg-2">{why}</p>
      <div className="mt-4">
        <SelfHostSteps />
      </div>
      {children && <div className="mt-4 border-t border-white/[0.07] pt-4">{children}</div>}
    </div>
  );
}
