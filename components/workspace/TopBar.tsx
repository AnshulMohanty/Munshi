"use client";
import { AudioLines, CalendarDays, MessageCircle, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { EN_WEEKDAYS, fmtShort, weekday } from "@/lib/law/dates";
import { Dot, Seal, Tip, cx } from "../ui/bits";

const STAGE: Record<string, string> = { notice: "Notice", complaint: "Complaint", filed: "Filed" };

export function TopBar() {
  const cases = useMunshi((s) => s.cases);
  const activeId = useMunshi((s) => s.activeId);
  const selectCase = useMunshi((s) => s.selectCase);
  const asOf = useMunshi((s) => s.asOf);
  const setAsOf = useMunshi((s) => s.setAsOf);
  const integrations = useMunshi((s) => s.integrations);
  const muted = useMunshi((s) => s.muted);
  const setMuted = useMunshi((s) => s.setMuted);
  const speaking = useMunshi((s) => s.speaking);
  const reset = useMunshi((s) => s.reset);

  return (
    <header className="no-print flex h-[60px] shrink-0 items-center gap-4 px-4">
      <div className="flex items-center gap-2.5">
        <Seal size={32} speaking={speaking} />
        <div className="leading-none">
          <div className="font-display text-[23px] tracking-tight text-fg">Munshi</div>
          <div className="mt-0.5 whitespace-nowrap font-mono text-[9.5px] uppercase tracking-[0.18em] text-fg-3">मुंशी · court clerk</div>
        </div>
      </div>

      <nav className="ml-4 hidden items-center gap-1 rounded-full border border-line bg-white/[0.02] p-1 md:flex" aria-label="Cases">
        {cases.map((c) => {
          const today = c.hearings.some((h) => h.date === asOf);
          const on = c.id === activeId;
          return (
            <button
              key={c.id}
              onClick={() => selectCase(c.id)}
              className={cx(
                "relative flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] transition-all duration-300",
                on ? "bg-slab-3 text-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]" : "text-fg-3 hover:text-fg-2",
              )}
            >
              <span className="font-medium">{c.clientName}</span>
              <span className={cx("font-mono text-[10px] uppercase tracking-wider", on ? "text-brass" : "text-fg-3")}>{STAGE[c.stage]}</span>
              {today && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-brass pulse-ring" title="Hearing today" />}
            </button>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <Tip tip={<>Demo date. Munshi counts every deadline from this day. Click to change it.</>}>
          <label className="relative flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-line-2 bg-white/[0.03] py-1.5 pl-2.5 pr-3 text-[12px] text-fg-2 transition hover:border-brass/40">
            <CalendarDays className="size-3.5 text-brass" />
            <span className="tnum">
              {EN_WEEKDAYS[weekday(asOf)].slice(0, 3)}, {fmtShort(asOf)}
            </span>
            <span className="rounded bg-brass/15 px-1.5 py-px font-mono text-[9.5px] uppercase tracking-wider text-brass">today</span>
            <input
              type="date"
              value={asOf}
              onChange={(e) => e.target.value && setAsOf(e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="Change today's date"
            />
          </label>
        </Tip>

        <div className="hidden items-center gap-1 rounded-full border border-line bg-white/[0.02] px-1 py-1 lg:flex">
          <Service
            icon={<Sparkles className="size-3.5" />}
            on={integrations.ai}
            onText="AI"
            offText="Offline"
            tip={integrations.ai ? "AI understands free-form Hindi, Hinglish and English." : "Built-in parser for the core commands. Set ANTHROPIC_API_KEY to understand any phrasing."}
          />
          <Service
            icon={<AudioLines className="size-3.5" />}
            on={integrations.tts}
            onText="Sarvam"
            offText="Browser"
            tip={integrations.tts ? "Natural Indian voices in 11 languages (Sarvam Bulbul)." : "Using your browser's voice. Set SARVAM_API_KEY for natural Indian voices."}
          />
          <Service
            icon={<MessageCircle className="size-3.5" />}
            on={integrations.whatsapp}
            onText="Live"
            offText="Preview"
            tip={integrations.whatsapp ? "Client updates go out on WhatsApp." : "Client updates play on the phone preview. Set WHATSAPP_TOKEN to send for real."}
          />
        </div>

        <Tip tip={muted ? "Unmute Munshi" : "Mute Munshi's voice"}>
          <button
            onClick={() => setMuted(!muted)}
            className="grid size-8 place-items-center rounded-full border border-line-2 text-fg-2 transition hover:text-fg"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </Tip>
        <Tip tip="Reset the demo to the start">
          <button
            onClick={reset}
            className="grid size-8 place-items-center rounded-full border border-line-2 text-fg-2 transition hover:rotate-[-90deg] hover:text-fg"
            aria-label="Reset demo"
          >
            <RotateCcw className="size-4" />
          </button>
        </Tip>
      </div>
    </header>
  );
}

function Service({ icon, on, onText, offText, tip }: { icon: React.ReactNode; on: boolean; onText: string; offText: string; tip: string }) {
  return (
    <Tip tip={tip}>
      <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] text-fg-3">
        <span className={on ? "text-jade" : "text-fg-3"}>{icon}</span>
        <span className={cx("font-medium", on ? "text-fg" : "text-fg-2")}>{on ? onText : offText}</span>
        <Dot tone={on ? "on" : "off"} />
      </span>
    </Tip>
  );
}
