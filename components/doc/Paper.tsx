"use client";
import { motion } from "motion/react";
import { ShieldCheck } from "lucide-react";
import type { Para, RenderedDoc, Seg } from "@/lib/templates";
import { sectionById } from "@/lib/law/sections";
import { FIELD_META, type FieldKey } from "@/lib/types";
import { cx } from "../ui/bits";

interface Props {
  doc: RenderedDoc;
  fresh: boolean;
  changed: { fields: FieldKey[]; at: number } | null;
  lang?: "hi" | "en";
}

export function Paper({ doc, fresh, changed, lang = "hi" }: Props) {
  const recent = changed;
  return (
    <article className="paper print-area mx-auto w-full max-w-[800px] px-[clamp(28px,7%,84px)] pb-24 pl-[clamp(56px,11%,104px)] pt-14">
      <div className="no-print -mt-6 mb-8 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-ink-3">
        <span>Draft · for advocate&apos;s approval</span>
        <span>{doc.titleEn}</span>
      </div>
      <div className={lang === "en" ? "latin" : "deva"}>
        {doc.paras.map((p, i) => (
          <motion.div
            key={p.id}
            initial={fresh ? { opacity: 0, y: 10, filter: "blur(4px)" } : false}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.55, delay: fresh ? 0.08 + i * 0.07 : 0, ease: [0.16, 1, 0.3, 1] }}
          >
            <ParaView p={p} changed={recent} />
          </motion.div>
        ))}
      </div>
      <div className="no-print mt-14 flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-3">
        <span className="h-px w-10 bg-ink-3/40" /> 1 <span className="h-px w-10 bg-ink-3/40" />
      </div>
    </article>
  );
}

function ParaView({ p, changed }: { p: Para; changed: Props["changed"] }) {
  const body = <Segs segs={p.segs} changed={changed} />;
  switch (p.kind) {
    case "court":
      return <h2 className="text-center text-[19px] font-bold leading-[1.7]">{body}</h2>;
    case "caseno":
      return <p className="mb-6 text-center text-[14px] text-ink-2">{body}</p>;
    case "party":
      return (
        <div className="my-1">
          <p>{body}</p>
          {p.right?.map((line, i) => (
            <p key={i} className="text-right font-semibold">
              <Segs segs={line} changed={changed} />
            </p>
          ))}
        </div>
      );
    case "versus":
      return <p className="my-1 text-center font-bold tracking-[0.3em]">{body}</p>;
    case "title":
      return (
        <p className="mx-auto my-6 max-w-[92%] border-y border-ink/15 py-3 text-center font-semibold leading-[1.9]">{body}</p>
      );
    case "salute":
    case "to":
    case "verify":
    case "annex":
      return <p className={cx("my-3 whitespace-pre-line", p.kind === "annex" && "text-[14.5px]")}>{body}</p>;
    case "meta": {
      const text = p.segs.map((s) => (typeof s === "string" ? s : "")).join("");
      const [a, b] = text.split("\t\t");
      return (
        <p className="my-3 flex justify-between text-[14px] text-ink-2">
          <span>{a}</span>
          <span>{b}</span>
        </p>
      );
    }
    case "body":
      return (
        <div className="my-2.5 grid grid-cols-[30px_1fr]">
          <span className="font-semibold text-ink-2">{p.n}.</span>
          <p className="text-justify">{body}</p>
        </div>
      );
    case "head":
      return <h3 className="mb-2 mt-8 text-center font-bold underline decoration-1 underline-offset-[6px]">{body}</h3>;
    case "prayer":
      return <p className="my-2 indent-10 text-justify">{body}</p>;
    case "sign":
      return (
        <div className="my-8 flex items-end justify-between gap-6">
          <p className="whitespace-pre-line text-[14.5px] text-ink-2">{body}</p>
          <div className="text-right leading-[1.75]">
            {p.right?.map((line, i) => (
              <p key={i} className={cx(i === 0 && "font-semibold")}>
                <Segs segs={line} changed={changed} />
              </p>
            ))}
          </div>
        </div>
      );
  }
}

function Segs({ segs, changed }: { segs: Seg[]; changed: Props["changed"] }) {
  return (
    <>
      {segs.map((s, i) => {
        if (typeof s === "string") return <span key={i}>{s}</span>;
        if ("ai" in s) {
          return (
            <span key={i} className="relative">
              <Segs segs={s.segs} changed={changed} />
              <span className="no-print ml-1 rounded bg-sky/15 px-1 align-super font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#3d5fb3]">AI</span>
            </span>
          );
        }
        if ("blank" in s) {
          return (
            <span key={i} className="fv-blank" title={`Missing: ${FIELD_META[s.blank]?.label ?? s.blank}`}>
              {s.t}
            </span>
          );
        }
        if ("cite" in s) return <Cite key={i} id={s.cite} text={s.t} />;
        if ("law" in s) {
          return (
            <span key={i}>
              {s.t}
              <span className="no-print relative -top-px ml-1.5 inline-flex items-center gap-1 rounded-full border border-[#2f8f62]/30 bg-[#2f8f62]/10 px-1.5 py-px align-middle font-sans text-[9.5px] font-semibold leading-4 tracking-wide text-[#22724c]">
                ↻ {s.law} · 1 Jul 2024
              </span>
            </span>
          );
        }
        const hit = changed?.fields.includes(s.f);
        return (
          <span key={hit ? `${i}-${changed!.at}` : i} className={cx("fv", hit && "ink-mark")} title={FIELD_META[s.f]?.label}>
            {s.t}
          </span>
        );
      })}
    </>
  );
}

function Cite({ id, text }: { id: string; text: string }) {
  const sec = sectionById(id);
  return (
    <span className="group/cite relative">
      <span className="cite">{text}</span>
      {sec && (
        <span className="no-print pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-[300px] -translate-x-1/2 translate-y-1 rounded-xl border border-white/10 bg-[#17171b] p-3.5 font-sans text-[12px] leading-relaxed text-fg-2 opacity-0 shadow-2xl transition duration-200 group-hover/cite:translate-y-0 group-hover/cite:opacity-100">
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-jade">
            <ShieldCheck className="size-3.5" /> Verified citation
          </span>
          <span className="mt-1.5 block text-[13px] font-medium text-fg">
            S.{sec.section} · {sec.title}
          </span>
          <span className="mt-1 block text-fg-3">{sec.act}</span>
          <span className="mt-2 block">{sec.summary}</span>
        </span>
      )}
    </span>
  );
}
