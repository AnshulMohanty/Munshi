import { cite, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "../base";
import { advocateEn, chamberEn, ve, wordsEn } from "../en-base";
import { fmtDot } from "../../law/dates";

/** Statutory demand notice under S.138(b) NI Act, in English. */
export function legalNoticeEn(ctx: TemplateCtx): RenderedDoc {
  const p = "ntc";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });

  const paras: Para[] = [
    { id: `${p}-title`, kind: "court", segs: ["LEGAL NOTICE"] },
    { id: `${p}-mode`, kind: "meta", segs: [`By Registered Post / Speed Post\t\tDated: ${fmtDot(ctx.asOf)}`] },
    {
      id: `${p}-to`, kind: "to",
      segs: ["To,\n", ve(ctx, "accusedName"), "\nS/o Shri ", ve(ctx, "accusedFather"), "\nR/o ", ve(ctx, "accusedAddress")],
    },
    {
      id: `${p}-subject`, kind: "title",
      segs: [
        "Subject: Legal notice under ", cite("NI-138", "Section 138"),
        " of the Negotiable Instruments Act, 1881 for dishonour of cheque No. ", ve(ctx, "chequeNo"), " dated ",
        ve(ctx, "chequeDate"), " for ", ve(ctx, "amount"), ".",
      ],
    },
    {
      id: `${p}-salute`, kind: "salute",
      segs: [
        "Sir,\nUnder instructions from and on behalf of my client, ", ve(ctx, "complainantName"), ", son of Shri ",
        ve(ctx, "complainantFather"), ", resident of ", ve(ctx, "complainantAddress"),
        ", I hereby serve upon you the following legal notice:—",
      ],
    },
    body("debt", [
      "That you received a sum of ", ve(ctx, "amount"), " (", wordsEn(ctx), ") from my client towards ", ve(ctx, "debtNature"), ".",
    ]),
    body("cheque", [
      "That in discharge of the said liability you issued cheque No. ", ve(ctx, "chequeNo"), " dated ", ve(ctx, "chequeDate"),
      ", drawn on ", ve(ctx, "draweeBank"), ", in favour of my client.",
    ]),
    body("dishonour", [
      "That when my client presented the said cheque on ", ve(ctx, "presentedDate"), " at ", ve(ctx, "payeeBank"),
      ", it was returned unpaid on ", ve(ctx, "memoDate"), " with the remark “", ve(ctx, "dishonourReason"),
      "”, of which my client received information on ", ve(ctx, "memoReceivedDate"), ".",
    ]),
    body("demand", [
      "That by this notice you are called upon to pay the said cheque amount of ", ve(ctx, "amount"), " (", wordsEn(ctx),
      ") to my client within fifteen days of the receipt of this notice, failing which my client shall be constrained to file a complaint against you under ",
      cite("NI-138", "Section 138"), " read with ", cite("NI-142", "Section 142"),
      " of the Negotiable Instruments Act, 1881 before the competent court, entirely at your risk as to costs and consequences.",
    ]),
    {
      id: `${p}-sign`, kind: "sign", segs: ["Copy to: the client"],
      right: [[advocateEn(ctx)], ["Advocate"], [chamberEn(ctx)]],
    },
  ];
  return { kind: "notice", title: "Legal notice", titleEn: "Legal notice · S.138(b)", paras };
}
