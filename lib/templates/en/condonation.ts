import { cite, derived, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "../base";
import { countEn, courtBlockEn, signBlockEn, ve } from "../en-base";
import { delayParaFromEn, delayParaFromHi } from "../en-values";
import { fmtDot } from "../../law/dates";

/** Application for condonation of delay under the proviso to S.142(1)(b) NI Act, in English. */
export function condonationEn(ctx: TemplateCtx): RenderedDoc {
  const { lim, c } = ctx;
  const p = "cnd";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const days = lim.verdict.state === "late" ? lim.verdict.days : 0;
  const daysSeg = countEn(days, "noticeServedDate");

  const fromEn = c.delayReason?.en ? delayParaFromEn(c.delayReason.en) : null;
  const hiReason = c.delayReason?.hi || c.docs.find((d) => d.kind === "condonation")?.ai?.reason;
  const reasonSegs: Seg[] = fromEn
    ? [fromEn]
    : hiReason
      ? [delayParaFromHi(hiReason)]
      :["That the delay was caused because ", { blank: "noticeServedDate", t: "[reason for the delay, to be confirmed with the advocate]" }, "."];

  const medical = /hospital|अस्पताल|admit|bimar|beemar|बीमार/i.test(c.delayReason?.said ?? "");

  const paras: Para[] = [
    ...courtBlockEn(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: [
        "APPLICATION UNDER THE PROVISO TO ", cite("NI-142", "SECTION 142(1)(b)"),
        " OF THE NEGOTIABLE INSTRUMENTS ACT, 1881 FOR CONDONATION OF DELAY IN FILING THE COMPLAINT",
      ],
    },
    { id: `${p}-salute`, kind: "salute", segs: ["MOST RESPECTFULLY SHOWETH:"] },
    body("filed", [
      "That the complainant is filing a complaint against the accused under ", cite("NI-138", "Section 138"),
      " of the Negotiable Instruments Act, 1881 before this Hon'ble Court.",
    ]),
    body("dates", [
      "That the legal notice was served on the accused on ", ve(ctx, "noticeServedDate"),
      ", the period of fifteen days for payment expired on ", derived(lim.paymentEnds, "noticeServedDate"),
      ", and the cause of action arose on ", derived(lim.causeOfAction, "noticeServedDate"),
      ". The last date for filing the complaint was ", derived(lim.effectiveLastDate, "noticeServedDate"), ".",
    ]),
    body("delay", [
      `That the complaint is being filed on ${fmtDot(ctx.asOf)}, with a delay of `, daysSeg, " days.",
    ]),
    body("reason", reasonSegs),
    body("bona", [
      "That the delay is neither intentional nor deliberate, nor is it due to any negligence on the part of the complainant. The complainant has sufficient cause for the delay, and he would suffer irreparable loss if the delay is not condoned.",
    ]),
    { id: `${p}-prayer-h`, kind: "head", segs: ["PRAYER"] },
    {
      id: `${p}-prayer`, kind: "prayer",
      segs: [
        "It is, therefore, most respectfully prayed that this Hon'ble Court may be pleased to condone the delay of ", daysSeg,
        " days in filing the complaint, in the interest of justice, and to take the complaint on record for hearing.",
      ],
    },
    signBlockEn(ctx, p),
    {
      id: `${p}-annex`, kind: "annex",
      segs: [medical ? "Enclosure: Affidavit and medical records (discharge summary)" : "Enclosure: Affidavit"],
    },
  ];
  return { kind: "condonation", title: "Delay condonation", titleEn: "Delay condonation", paras };
}
