import { cite, derived, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "../base";
import { countEn, courtBlockEn, placeEn, signBlockEn, ve, wordsEn } from "../en-base";
import { fmtDot } from "../../law/dates";

/** Complaint under S.138 r/w S.142 NI Act, filed under S.223 BNSS, in English. */
export function complaint138En(ctx: TemplateCtx): RenderedDoc {
  const { lim } = ctx;
  const p = "cmp";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const late = lim.verdict.state === "late";

  const paras: Para[] = [
    ...courtBlockEn(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: [
        "COMPLAINT UNDER ", cite("NI-138", "SECTION 138"), " READ WITH ", cite("NI-142", "SECTION 142"),
        " OF THE NEGOTIABLE INSTRUMENTS ACT, 1881, AND ",
        { law: "CrPC 200 → BNSS 223", t: "SECTION 223 OF THE BHARATIYA NAGARIK SURAKSHA SANHITA, 2023" },
      ],
    },
    { id: `${p}-salute`, kind: "salute", segs: ["MOST RESPECTFULLY SHOWETH:"] },
    body("rel", [
      "That the complainant and the accused are known to each other. The accused had borrowed a sum of ", ve(ctx, "amount"),
      " (", wordsEn(ctx), ") from the complainant towards ", ve(ctx, "debtNature"),
      " and had assured the complainant of its early repayment.",
    ]),
    body("cheque", [
      "That in discharge of the said legally enforceable debt, the accused issued cheque No. ", ve(ctx, "chequeNo"),
      " dated ", ve(ctx, "chequeDate"), " for ", ve(ctx, "amount"), " (", wordsEn(ctx), "), drawn on ", ve(ctx, "draweeBank"),
      ", under his signature, in favour of the complainant.",
    ]),
    body("dishonour", [
      "That the complainant presented the said cheque for payment through his bank, ", ve(ctx, "payeeBank"), ", on ",
      ve(ctx, "presentedDate"), ", and it was returned unpaid on ", ve(ctx, "memoDate"), " with the remark “",
      ve(ctx, "dishonourReason"), "”, of which the complainant received information on ", ve(ctx, "memoReceivedDate"), ".",
    ]),
    body("notice", [
      "That the complainant, through his counsel, sent a legal notice dated ", ve(ctx, "noticeSentDate"),
      " to the accused by registered post / speed post demanding payment of the cheque amount, which was served on the accused on ",
      ve(ctx, "noticeServedDate"), ".",
    ]),
    body("default", [
      "That the accused failed to pay the cheque amount within fifteen days of service of the notice, which period expired on ",
      derived(lim.paymentEnds, "noticeServedDate"), ". The accused has thereby committed an offence punishable under ",
      cite("NI-138", "Section 138"), " of the Negotiable Instruments Act, 1881.",
    ]),
    body("limitation", [
      "That the cause of action arose on ", derived(lim.causeOfAction, "noticeServedDate"), ". ",
      ...(late
        ? [
            "A separate application under the proviso to ", cite("NI-142", "Section 142(1)(b)"),
            " for condonation of the delay of ", countEn(lim.verdict.days, "noticeServedDate"),
            " days in filing this complaint is filed along with it.",
          ]
        : [
            "This complaint is filed within the period of one month prescribed by ", cite("NI-142", "Section 142(1)(b)"), ".",
          ]),
    ]),
    body("jurisdiction", [
      "That the complainant maintains his account at ", ve(ctx, "payeeBank"),
      ", where the cheque was delivered for collection, which lies within the jurisdiction of this Hon'ble Court. This Hon'ble Court therefore has jurisdiction to try this complaint under ",
      cite("NI-142", "Section 142(2)(a)"), " of the Negotiable Instruments Act, 1881.",
    ]),
    body("affidavit", [
      "That in support of this complaint the complainant files his affidavit under ", cite("NI-145", "Section 145"),
      " of the Negotiable Instruments Act, 1881 and the original documents mentioned in the list below.",
    ]),
    { id: `${p}-prayer-h`, kind: "head", segs: ["PRAYER"] },
    {
      id: `${p}-prayer`, kind: "prayer",
      segs: [
        "It is, therefore, most respectfully prayed that this Hon'ble Court may be pleased to summon the accused, try him and punish him under ",
        cite("NI-138", "Section 138"),
        " of the Negotiable Instruments Act, 1881, and to award suitable compensation to the complainant out of the fine imposed. It is further prayed that the accused be directed to pay interim compensation of up to twenty per cent of the cheque amount under ",
        cite("NI-143A", "Section 143A"), " of the said Act.",
      ],
    },
    signBlockEn(ctx, p),
    { id: `${p}-verify-h`, kind: "head", segs: ["VERIFICATION"] },
    {
      id: `${p}-verify`, kind: "verify",
      segs: [
        "I, ", ve(ctx, "complainantName"), `, the complainant above-named, do hereby verify that the contents of paragraphs 1 to ${n}`,
        " of this complaint are true and correct to my personal knowledge and belief. No part of it is false and nothing material has been concealed.\n",
        `Verified at ${placeEn(ctx)} on ${fmtDot(ctx.asOf)}.`,
      ],
    },
    { id: `${p}-annex-h`, kind: "head", segs: ["LIST OF DOCUMENTS"] },
    {
      id: `${p}-annex`, kind: "annex",
      segs: [
        "1. Original cheque No. ", ve(ctx, "chequeNo"), "\n",
        "2. Return memo of the bank dated ", ve(ctx, "memoDate"), "\n",
        "3. Copy of the legal notice dated ", ve(ctx, "noticeSentDate"), "\n",
        "4. Postal receipt and tracking report\n",
        "5. Affidavit under ", cite("NI-145", "Section 145"), " of the Negotiable Instruments Act, 1881",
      ],
    },
  ];

  return { kind: "complaint", title: "Complaint", titleEn: "Complaint · S.138", paras };
}
