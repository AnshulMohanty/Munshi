import { cite, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "../base";
import { advocateEn, chamberEn, courtBlockEn, placeEn, ve } from "../en-base";
import { fmtDot } from "../../law/dates";

/** Vakalatnama by the complainant appointing the advocate, in English. */
export function vakalatnamaEn(ctx: TemplateCtx): RenderedDoc {
  const { advocate } = ctx;
  const p = "vkl";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const adv = advocateEn(ctx);
  const date = fmtDot(ctx.asOf);

  const paras: Para[] = [
    { id: `${p}-head`, kind: "court", segs: ["VAKALATNAMA"] },
    ...courtBlockEn(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: ["COMPLAINT UNDER ", cite("NI-138", "SECTION 138"), " OF THE NEGOTIABLE INSTRUMENTS ACT, 1881"],
    },
    {
      id: `${p}-appoint`, kind: "salute",
      segs: [
        "I, ", ve(ctx, "complainantName"), ", son of Shri ", ve(ctx, "complainantFather"), ", resident of ",
        ve(ctx, "complainantAddress"),
        `, the complainant in the above case, do hereby appoint and retain ${adv}, Advocate (Enrolment No. ${advocate.enrolment}), ${chamberEn(ctx)}`,
        ", as my Advocate in the above case, and authorise the said Advocate:—",
      ],
    },
    body("appear", [
      "To appear, plead, act and argue on my behalf in the above case before this Hon'ble Court, or before any court to which the case may be transferred.",
    ]),
    body("file", [
      "To prepare and file the complaint, applications, affidavits, lists of documents and witnesses, objections and all other papers in the case, and to sign them on my behalf wherever the law permits.",
    ]),
    body("witness", [
      "To have witnesses summoned, to produce documents, and to examine and cross-examine witnesses.",
    ]),
    body("compromise", [
      "To withdraw the case, or to compromise it, including compounding of the offence under ", cite("NI-147", "Section 147"),
      " of the Negotiable Instruments Act, 1881, only with my express written consent.",
    ]),
    body("receive", [
      "To receive on my behalf notices, summonses, documents, copies of orders and certified copies, and to take back documents filed in the case.",
    ]),
    body("engage", [
      "To engage any other advocate to appear and act on my behalf in the case whenever the said Advocate considers it necessary.",
    ]),
    body("ratify", [
      "I agree to ratify and confirm all acts done under this authority by the said Advocate, or by any advocate so engaged, as if done by me personally.",
    ]),
    {
      id: `${p}-close`, kind: "verify",
      segs: [
        `IN WITNESS WHEREOF I have signed this Vakalatnama at ${placeEn(ctx)} on ${date}, after reading it, or having it read over to me, and understanding its contents.`,
      ],
    },
    { id: `${p}-stamp`, kind: "annex", segs: ["Advocates' welfare fund stamp affixed as per rules."] },
    {
      id: `${p}-sign`, kind: "sign",
      segs: [`Place: ${placeEn(ctx)}\nDate: ${date}`],
      right: [["Signature of the client"], [ve(ctx, "complainantName")], ["Complainant"]],
    },
    { id: `${p}-accept-h`, kind: "head", segs: ["ACCEPTED"] },
    {
      id: `${p}-accept`, kind: "sign",
      segs: [`Date: ${date}`],
      right: [[adv], ["Advocate"], [`Enrolment No. ${advocate.enrolment}`], [chamberEn(ctx)]],
    },
  ];

  return { kind: "vakalatnama", title: "Vakalatnama", titleEn: "Vakalatnama", paras };
}
