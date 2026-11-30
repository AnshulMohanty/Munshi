"use client";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileDown, Printer, ShieldAlert, ShieldCheck } from "lucide-react";
import { useActiveCase, useMunshi } from "@/lib/store";
import { DOC_ORDER, renderFor } from "@/lib/derive";
import { DOC_LABEL, paraText, type RenderedDoc } from "@/lib/templates";
import { guardText } from "@/lib/law/sections";
import { Paper } from "./Paper";
import { Tip, cx } from "../ui/bits";

export function DocumentStage() {
  const c = useActiveCase();
  const asOf = useMunshi((s) => s.asOf);
  const activeDoc = useMunshi((s) => s.activeDoc);
  const setActiveDoc = useMunshi((s) => s.setActiveDoc);
  const lastChange = useMunshi((s) => s.lastChange);
  const exportDoc = useMunshi((s) => s.exportDoc);

  const freshDoc = useMunshi((s) => s.freshDoc);
  const setDocLang = useMunshi((s) => s.setDocLang);
  const lang = c.docLang ?? "hi";

  const kinds = DOC_ORDER.filter((k) => c.docs.some((d) => d.kind === k));
  const kind = activeDoc && kinds.includes(activeDoc) ? activeDoc : kinds[kinds.length - 1] ?? null;

  // derived on every render; the React compiler memoises it
  const doc = kind ? renderFor(c, kind, asOf) : null;
  const audit = doc ? auditDoc(doc) : null;
  const fresh = !!freshDoc && freshDoc.caseId === c.id && freshDoc.kind === kind;

  // bring the freshly highlighted change into view, like a clerk pointing at the line
  const scrollRef = useRef<HTMLDivElement>(null);
  const changedAt = lastChange?.at ?? 0;
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [c.id, kind]);
  useEffect(() => {
    if (!changedAt) return;
    const t = setTimeout(() => {
      scrollRef.current?.querySelector(".ink-mark")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 260);
    return () => clearTimeout(t);
  }, [changedAt, kind]);

  return (
    <section className="relative flex min-h-[640px] min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-desk-2/60 lg:min-h-0">
      {/* toolbar */}
      <div className="no-print flex h-[52px] shrink-0 items-center gap-2 border-b border-line px-3">
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
          {kinds.length === 0 && <span className="px-2 text-[12.5px] text-fg-3">No documents yet</span>}
          {kinds.map((k) => (
            <button
              key={k}
              onClick={() => setActiveDoc(k)}
              className={cx(
                "flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[12.5px] transition",
                k === kind ? "bg-white/[0.06] text-fg" : "text-fg-3 hover:text-fg-2",
              )}
            >
              <span className="font-deva-sans">{DOC_LABEL[k].hi}</span>
              <span className="text-fg-3">{DOC_LABEL[k].en}</span>
            </button>
          ))}
        </div>
        {audit && (
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-lg border border-line-2 p-0.5 text-[11.5px]" role="group" aria-label="Document language">
              {(["hi", "en"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => lang !== l && setDocLang(l)}
                  className={cx("rounded-md px-2 py-1 transition", lang === l ? "bg-white/[0.08] text-fg" : "text-fg-3 hover:text-fg-2")}
                >
                  {l === "hi" ? "हिन्दी" : "English"}
                </button>
              ))}
            </div>
            <Tip tip="Every section cited is checked against Munshi's verified list. Hover a citation in the document to read it.">
              <span
                className={cx(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px]",
                  audit.bad.length ? "border-sindoor/40 bg-sindoor/10 text-sindoor" : "border-jade/25 bg-jade/10 text-jade",
                )}
              >
                {audit.bad.length ? <ShieldAlert className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
                {audit.bad.length ? `${audit.bad.length} unverified section` : `${audit.cites} citations verified`}
              </span>
            </Tip>
            {audit.blanks > 0 && (
              <span className="rounded-full border border-saffron/30 bg-saffron/10 px-2.5 py-1 text-[11.5px] text-saffron">
                {audit.blanks} blank{audit.blanks > 1 ? "s" : ""}
              </span>
            )}
            <button
              onClick={() => exportDoc("docx")}
              className="flex items-center gap-1.5 rounded-lg border border-line-2 px-2.5 py-1.5 text-[12px] text-fg-2 transition hover:border-brass/40 hover:text-fg"
            >
              <FileDown className="size-3.5" /> Word
            </button>
            <button
              onClick={() => exportDoc("pdf")}
              className="flex items-center gap-1.5 rounded-lg border border-line-2 px-2.5 py-1.5 text-[12px] text-fg-2 transition hover:border-brass/40 hover:text-fg"
            >
              <Printer className="size-3.5" /> PDF
            </button>
          </div>
        )}
      </div>

      {/* desk */}
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-56 pt-8 sm:px-8">
        <AnimatePresence mode="wait">
          {doc ? (
            <motion.div
              key={`${c.id}-${kind}-${lang}`}
              initial={{ opacity: 0, y: 18, rotate: -0.4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <Paper doc={doc} fresh={fresh} changed={lastChange} lang={lang} />
            </motion.div>
          ) : (
            <EmptyStage key="empty" />
          )}
        </AnimatePresence>
      </div>

    </section>
  );
}

function auditDoc(doc: RenderedDoc) {
  const cites = doc.paras.flatMap((p) => p.segs.filter((s) => typeof s === "object" && "cite" in s)).length;
  const bad = guardText(doc.paras.map(paraText).join("\n")).bad;
  const blanks = doc.paras
    .flatMap((p) => [...p.segs, ...(p.right?.flat() ?? [])])
    .filter((s) => typeof s === "object" && "blank" in s).length;
  return { cites, bad, blanks };
}

function EmptyStage() {
  const c = useActiveCase();
  const steps = [
    { n: "01", t: "Import the client meeting", d: "Recorded on Wispr Notetaker. Every fact keeps the line it came from." },
    { n: "02", t: "Speak the instruction", d: "Hindi, Hinglish or English, through Wispr Flow. Correct yourself mid-sentence." },
    { n: "03", t: "Approve and print", d: "Court-format Hindi, deadlines checked in code, citations verified." },
  ];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative mx-auto flex max-w-[640px] flex-col items-center pt-[1vh] text-center"
    >
      <div className="relative mb-7 h-[112px] w-[168px]">
        {[-7, 4, -1].map((r, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: r }}
            transition={{ delay: 0.1 + i * 0.12, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 rounded-[3px] bg-paper"
            style={{
              opacity: 0.08 + i * 0.05,
              boxShadow: "0 30px 60px -20px rgb(0 0 0 / .7)",
              backgroundImage: "repeating-linear-gradient(180deg, transparent 0 17px, rgb(0 0 0 / .08) 17px 18px)",
            }}
          />
        ))}
        <div className="absolute inset-0 grid place-items-center font-deva text-[28px] text-paper/25">परिवाद</div>
      </div>
      <h2 className="font-display text-[42px] leading-[1] tracking-tight text-fg">
        Speak it. <span className="italic text-brass">Munshi drafts it.</span>
      </h2>
      <p className="mt-4 max-w-[460px] text-[14.5px] leading-relaxed text-fg-2">
        The way you&apos;d tell your munshi, except this one never mistypes a date and never misses a deadline.
      </p>
      <div className="mt-7 grid w-full gap-px overflow-hidden rounded-2xl border border-line bg-line text-left sm:grid-cols-3">
        {steps.map((s, i) => {
          const done = (i === 0 && c.imported) || (i === 1 && c.docs.length > 0);
          return (
            <div key={s.n} className="bg-slab p-4">
              <div className={cx("font-mono text-[11px]", done ? "text-jade" : "text-brass")}>{done ? "✓ done" : s.n}</div>
              <div className="mt-2 text-[13.5px] font-medium text-fg">{s.t}</div>
              <div className="mt-1 text-[12px] leading-relaxed text-fg-3">{s.d}</div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
