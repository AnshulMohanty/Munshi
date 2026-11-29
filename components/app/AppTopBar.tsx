"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { ModeBadge } from "@/components/site/ModeBadge";
import { Mark } from "@/components/brand/Logo";
import { useActiveCase, useMunshi } from "@/lib/store";
import { fmtLong } from "@/lib/law/dates";
import { resetChamber } from "@/lib/client/boot";
import { NAV, isActive } from "./Rail";

const TITLES: Record<string, string> = {
  "/app": "Today",
  "/app/cases": "Cases",
  "/app/meetings": "Meetings",
  "/app/diary": "Diary",
  "/app/ask": "Ask Munshi",
  "/app/settings": "Settings",
};

export function AppTopBar() {
  const path = usePathname();
  const asOf = useMunshi((s) => s.asOf);
  const setAsOf = useMunshi((s) => s.setAsOf);
  const muted = useMunshi((s) => s.muted);
  const setMuted = useMunshi((s) => s.setMuted);
  const mode = useMunshi((s) => s.mode);
  const user = useMunshi((s) => s.user);
  const c = useActiveCase();
  const dateRef = useRef<HTMLInputElement>(null);
  const [resetting, setResetting] = useState(false);
  const onCase = path.startsWith("/app/case/");

  return (
    <header className="glass-bar relative z-30 mx-3 mt-3 flex h-[58px] shrink-0 items-center gap-3 rounded-2xl px-3 sm:mx-4 sm:px-4">
      <Link href="/" className="md:hidden" aria-label="Munshi home">
        <Mark size={24} />
      </Link>
      <div className="hidden min-w-0 flex-1 sm:block">
        {onCase && c ? (
          <div className="flex min-w-0 items-baseline gap-2.5">
            <Link href="/app/cases" className="hidden text-[13px] text-fg-3 hover:text-fg-2 sm:inline">
              Cases /
            </Link>
            <span className="truncate font-display text-[21px] leading-none text-fg">{c.title}</span>
            <span className="hidden truncate text-[12.5px] text-fg-3 lg:inline">
              {c.clientName} · {c.stage === "filed" ? "Filed" : c.stage === "notice" ? "Notice stage" : "Complaint stage"}
            </span>
          </div>
        ) : (
          <span className="font-display text-[21px] leading-none text-fg">{TITLES[path] ?? "Munshi"}</span>
        )}
      </div>

      <nav className="flex flex-1 items-center gap-0.5 overflow-x-auto sm:flex-none md:hidden">
        {NAV.slice(0, 5).map((n) => (
          <Link key={n.href} href={n.href} className={`rounded-lg p-2 ${isActive(path, n.href) ? "bg-white/10 text-fg" : "text-fg-3"}`} aria-label={n.label}>
            <n.icon className="size-4" />
          </Link>
        ))}
      </nav>

      <button
        onClick={() => dateRef.current?.showPicker?.()}
        className="relative hidden h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 text-[12px] text-fg-2 transition hover:border-white/20 sm:flex"
        title="The demo's 'today'. Deadlines are counted from this date."
      >
        <CalendarClock className="size-3.5 text-brass" />
        <span className="whitespace-nowrap">{fmtLong(asOf)}</span>
        <input
          ref={dateRef}
          type="date"
          value={asOf}
          onChange={(e) => e.target.value && setAsOf(e.target.value)}
          className="pointer-events-none absolute inset-0 opacity-0"
          tabIndex={-1}
          aria-label="Change today's date"
        />
      </button>
      <ModeBadge compact />
      <button
        onClick={() => setMuted(!muted)}
        className="grid size-9 place-items-center rounded-full text-fg-2 transition hover:bg-white/[0.06] hover:text-fg"
        aria-label={muted ? "Unmute Munshi" : "Mute Munshi"}
        title={muted ? "Munshi is muted" : "Munshi speaks replies"}
      >
        {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
      </button>
      {(mode === "local" || user?.kind === "demo") && (
        <button
          onClick={async () => {
            setResetting(true);
            await resetChamber();
            setResetting(false);
          }}
          className="grid size-9 place-items-center rounded-full text-fg-2 transition hover:bg-white/[0.06] hover:text-fg"
          aria-label="Reset the demo"
          title="Reset the demo chamber"
        >
          <RotateCcw className={`size-4 ${resetting ? "animate-spin" : ""}`} />
        </button>
      )}
    </header>
  );
}
