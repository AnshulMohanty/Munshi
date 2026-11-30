"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, AudioLines, Check, Quote } from "lucide-react";
import { useActiveCase, useMunshi } from "@/lib/store";
import { FIELDS, LANG_LABEL, type Fact, type FieldMeta } from "@/lib/types";
import { fmtHi, fmtShort } from "@/lib/law/dates";
import { amountToHindiWords, formatINR } from "@/lib/law/hindi";
import { Chip, cx } from "../ui/bits";

const GROUPS: { id: FieldMeta["group"]; label: string }[] = [
  { id: "parties", label: "Parties" },
  { id: "cheque", label: "Cheque" },
  { id: "dates", label: "Dates" },
  { id: "court", label: "Court" },
];

export function CasePanel() {
  const c = useActiveCase();
  const [tab, setTab] = useState<"facts" | "transcript">("facts");
  const focusField = useMunshi((s) => s.focusField);
  const setFocusField = useMunshi((s) => s.setFocusField);
  const toConfirm = Object.values(c.facts).filter((f) => f.value && f.confidence === "low").length;

  return (
    <aside className="slab no-print flex min-h-[420px] flex-col overflow-hidden rounded-2xl lg:min-h-0">
      <div className="border-b border-line px-5 pb-4 pt-5">
        <div className="eyebrow">Case file</div>
        <motion.h1
          key={c.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1.5 font-display text-[30px] leading-[1.05] tracking-tight text-fg"
        >
          {c.clientName}
        </motion.h1>
        <div className="mt-0.5 font-deva-sans text-[13px] text-fg-3">
          {c.clientNameHi} · {c.title}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip>S.138 NI Act</Chip>
          <Chip>Client speaks {LANG_LABEL[c.clientLang]}</Chip>
          {toConfirm > 0 && (
            <Chip className="border-saffron/30 bg-saffron/10 text-saffron">{toConfirm} to confirm</Chip>
          )}
        </div>
      </div>

      <MeetingCard />

      <div className="flex items-center gap-1 px-5 pt-3">
        {(["facts", "transcript"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cx(
              "rounded-md px-2.5 py-1 text-[12px] capitalize transition",
              tab === t ? "bg-white/[0.06] text-fg" : "text-fg-3 hover:text-fg-2",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-5 pt-2">
        {tab === "facts" ? (
          GROUPS.map((g) => (
            <section key={g.id} className="mt-3">
              <div className="eyebrow px-2 pb-1.5">{g.label}</div>
              <div className="space-y-px">
                {FIELDS.filter((f) => f.group === g.id && f.key !== "courtDistrict").map((meta) => (
                  <FactRow
                    key={meta.key}
                    meta={meta}
                    fact={c.facts[meta.key]}
                    onSource={() => {
                      setFocusField(meta.key);
                      setTab("transcript");
                    }}
                  />
                ))}
              </div>
            </section>
          ))
        ) : (
          <Transcript focusAt={focusField ? c.facts[focusField]?.evidence?.at ?? null : null} />
        )}
      </div>
    </aside>
  );
}

function MeetingCard() {
  const c = useActiveCase();
  const importing = useMunshi((s) => s.importing);
  const importMeeting = useMunshi((s) => s.importMeeting);
  const filled = Object.values(c.facts).filter((f) => f.value).length;

  if (c.imported) {
    return (
      <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-line bg-white/[0.02] px-3.5 py-2.5">
        <span className="grid size-7 place-items-center rounded-lg bg-jade/10 text-jade">
          <Check className="size-3.5" />
        </span>
        <div className="min-w-0 text-[12px] leading-tight">
          <div className="truncate text-fg-2">{c.meetingTitle}</div>
          <div className="mt-0.5 text-fg-3">
            {c.transcript.length ? "From Wispr Notetaker" : c.meetingWhen} · {filled} facts
          </div>
        </div>
      </div>
    );
  }

  const busy = importing === c.id;
  return (
    <div className="relative mx-4 mt-4 overflow-hidden rounded-xl border border-brass/25 bg-gradient-to-b from-brass/[0.08] to-transparent p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brass/15 text-brass">
          <AudioLines className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[13px] font-medium text-fg">{c.meetingTitle}</div>
          <div className="mt-0.5 text-[11.5px] text-fg-3">{c.meetingWhen} · 1:45 · Hinglish</div>
        </div>
      </div>
      <Waveform active={busy} />
      <button
        onClick={() => importMeeting()}
        disabled={busy}
        className="group mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-brass px-3 py-2 text-[13px] font-medium text-[#24190a] shadow-[0_8px_24px_-10px_rgb(214_173_98/0.8)] transition hover:bg-brass-2 disabled:opacity-80"
      >
        {busy ? (
          <>Reading the meeting… {filled}/18</>
        ) : (
          <>
            Import meeting <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
          </>
        )}
      </button>
    </div>
  );
}

const WAVE = Array.from({ length: 48 }, (_, i) => 0.25 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45)) * 0.75);

function Waveform({ active }: { active: boolean }) {
  return (
    <div className="mt-3 flex h-8 items-center gap-[3px]">
      {WAVE.map((h, i) => (
        <motion.span
          key={i}
          className="w-[3px] flex-1 rounded-full bg-brass/50"
          animate={active ? { scaleY: [h, h * 0.4 + 0.1, h], opacity: [0.5, 1, 0.5] } : { scaleY: h, opacity: 0.55 }}
          transition={active ? { duration: 0.9, repeat: Infinity, delay: (i % 12) * 0.05 } : { duration: 0.3 }}
          style={{ height: "100%", originY: 0.5 }}
        />
      ))}
    </div>
  );
}

function valueView(meta: FieldMeta, v: string) {
  if (meta.kind === "date") return { main: fmtShort(v), sub: fmtHi(v), mono: true };
  if (meta.kind === "money") return { main: `₹${formatINR(Number(v))}`, sub: amountToHindiWords(Number(v)), mono: true };
  if (meta.kind === "id") return { main: v, mono: true };
  return { main: v, mono: false };
}

function FactRow({ meta, fact, onSource }: { meta: FieldMeta; fact: Fact; onSource: () => void }) {
  const lastChange = useMunshi((s) => s.lastChange);
  const imported = useActiveCase().imported;
  const fresh = !!lastChange && lastChange.fields.includes(meta.key);
  const low = fact.value && fact.confidence === "low";
  const view = fact.value ? valueView(meta, fact.value) : null;
  const prevView = fact.prev ? valueView(meta, fact.prev) : null;

  return (
    <motion.div
      key={fresh ? `${meta.key}-${lastChange?.at}` : meta.key}
      initial={fresh ? { backgroundColor: "rgba(214,173,98,0.22)" } : false}
      animate={{ backgroundColor: "rgba(214,173,98,0)" }}
      transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
      className={cx(
        "group relative grid grid-cols-[96px_1fr] items-start gap-3 rounded-lg px-2 py-[7px]",
        low && "before:absolute before:inset-y-1.5 before:left-0 before:w-[2px] before:rounded-full before:bg-saffron",
      )}
    >
      <div className="pt-px text-[11.5px] text-fg-3">{meta.label}</div>
      <div className="min-w-0">
        <AnimatePresence mode="popLayout" initial={false}>
          {view ? (
            <motion.div
              key={fact.value}
              initial={{ opacity: 0, y: 4, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-start gap-2"
            >
              <div className="min-w-0 flex-1">
                <div className={cx("text-[13px] leading-snug text-fg", view.mono ? "tnum font-mono text-[12.5px]" : "font-deva-sans")}>
                  {prevView && <span className="mr-1.5 text-fg-3 line-through decoration-sindoor/70">{prevView.main}</span>}
                  {view.main}
                </div>
                {view.sub && <div className="mt-0.5 truncate font-deva-sans text-[11px] text-fg-3">{view.sub}</div>}
                {low && <div className="mt-0.5 text-[10.5px] font-medium text-saffron">Confirm karein · client unsure</div>}
              </div>
              {fact.evidence && (
                <button
                  onClick={onSource}
                  className="mt-0.5 opacity-0 transition group-hover:opacity-100"
                  title={`“${fact.evidence.quote}” ${fact.evidence.at ? `· ${fact.evidence.at}` : ""}`}
                  aria-label="Show where this came from"
                >
                  <Quote className="size-3.5 text-fg-3 hover:text-brass" />
                </button>
              )}
            </motion.div>
          ) : (
            <motion.div key="empty" className="pt-0.5">
              {imported ? (
                <span className="text-[11.5px] text-fg-3/80">— not said yet</span>
              ) : (
                <span className="inline-block h-[11px] w-16 rounded bg-white/[0.04]" />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function Transcript({ focusAt }: { focusAt: string | null }) {
  const c = useActiveCase();
  const sources = new Set(Object.values(c.facts).map((f) => f.evidence?.at).filter(Boolean));
  if (!c.transcript.length) {
    return <p className="px-2 py-6 text-[12.5px] text-fg-3">This case was imported earlier; the transcript is archived.</p>;
  }
  return (
    <ol className="space-y-1 pt-1">
      {c.transcript.map((l) => {
        const focus = focusAt === l.at;
        const src = c.imported && sources.has(l.at);
        return (
          <li
            key={l.at}
            ref={(el) => {
              if (focus && el) el.scrollIntoView({ block: "center", behavior: "smooth" });
            }}
            className={cx(
              "grid grid-cols-[42px_1fr] gap-2 rounded-lg px-2 py-2 transition",
              focus ? "bg-brass/12 ring-1 ring-brass/40" : src ? "bg-white/[0.02]" : "",
            )}
          >
            <span className="tnum pt-px font-mono text-[10.5px] text-fg-3">{l.at}</span>
            <div>
              <div className={cx("text-[10.5px] font-medium uppercase tracking-wider", l.speaker === "Client" ? "text-sky" : "text-brass")}>
                {l.speaker}
              </div>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-fg-2">{l.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
