import { GAP, cite, val, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "../base";
import { courtBlockEn, signBlockEn, ve, wordsEn } from "../en-base";
import { amountToEnglishWords } from "../en-words";
import { interimCap, interimFigure } from "../interim";
import { fmtDot } from "../../law/dates";

function interimWordsEn(ctx: TemplateCtx): Seg {
  const raw = val(ctx, "amount");
  const w = raw && Number.isFinite(Number(raw)) ? amountToEnglishWords(interimCap(Number(raw))) : "";
  return w ? { f: "amount", t: w } : { blank: "amount", t: GAP };
}

/** Application for interim compensation under S.143A NI Act, in English. */
export function interim143AEn(ctx: TemplateCtx): RenderedDoc {
  const { c } = ctx;
  const p = "itm";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const filed = c.filedOn ? fmtDot(c.filedOn) : GAP;

  const paras: Para[] = [
    ...courtBlockEn(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: [
        "APPLICATION UNDER ", cite("NI-143A", "SECTION 143A"),
        " OF THE NEGOTIABLE INSTRUMENTS ACT, 1881 FOR GRANT OF INTERIM COMPENSATION",
      ],
    },
    { id: `${p}-salute`, kind: "salute", segs: ["MOST RESPECTFULLY SHOWETH:"] },
    body("filed", [
      "That the complainant filed a complaint against the accused under ", cite("NI-138", "Section 138"),
      ` of the Negotiable Instruments Act, 1881 before this Hon'ble Court on ${filed}, which is pending.`,
    ]),
    body("cheque", [
      "That in discharge of a legally enforceable debt, the accused issued cheque No. ", ve(ctx, "chequeNo"), " dated ",
      ve(ctx, "chequeDate"), " for ", ve(ctx, "amount"), " (", wordsEn(ctx), "), drawn on ", ve(ctx, "draweeBank"),
      ", under his signature, in favour of the complainant, which was returned unpaid on ", ve(ctx, "memoDate"),
      " with the remark “", ve(ctx, "dishonourReason"), "”.",
    ]),
    body("notice", [
      "That despite service of the legal notice on ", ve(ctx, "noticeServedDate"),
      ", the accused did not pay the cheque amount within the stipulated period of fifteen days.",
    ]),
    body("plea", [
      `That the accused has appeared before this Hon'ble Court and, when the substance of the accusation was stated to him on ${GAP}, pleaded not guilty and claimed to be tried.`,
    ]),
    body("law", [
      "That under ", cite("NI-143A", "Section 143A(1)(a)"),
      ", in a summary trial or a summons case where the accused pleads not guilty to the accusation made in the complaint, this Hon'ble Court may order the drawer of the cheque to pay interim compensation to the complainant, which under ",
      cite("NI-143A", "Section 143A(2)"), " shall not exceed twenty per cent of the amount of the cheque.",
    ]),
    body("prima", [
      "That the cheque bears the signature of the accused, and under ", cite("NI-139", "Section 139"),
      " of the said Act it is to be presumed, unless the contrary is proved, that the complainant received the cheque in discharge of a debt or other liability. The complainant has a strong prima facie case.",
    ]),
    body("loss", [
      "That the complainant has been deprived of the cheque amount since the date of dishonour, and the trial is likely to take time. Unless interim compensation is granted, the complainant will continue to suffer financial loss.",
    ]),
    body("sum", [
      "That twenty per cent of the cheque amount of ", ve(ctx, "amount"), " comes to ", interimFigure(ctx), " (", interimWordsEn(ctx), ").",
    ]),
    { id: `${p}-prayer-h`, kind: "head", segs: ["PRAYER"] },
    {
      id: `${p}-prayer`, kind: "prayer",
      segs: [
        "It is, therefore, most respectfully prayed that this Hon'ble Court may be pleased to direct the accused to pay to the complainant interim compensation of ",
        interimFigure(ctx), " (", interimWordsEn(ctx), "), being twenty per cent of the cheque amount, under ",
        cite("NI-143A", "Section 143A"), " within sixty days from the date of the order, as provided in ",
        cite("NI-143A", "Section 143A(3)"), ", and to pass any other order deemed fit in the interest of justice.",
      ],
    },
    signBlockEn(ctx, p, "complainant", { date: GAP }),
    { id: `${p}-annex`, kind: "annex", segs: ["Enclosure: Supporting affidavit"] },
  ];

  return { kind: "interim", title: "Interim compensation application", titleEn: "Interim compensation · S.143A", paras };
}
