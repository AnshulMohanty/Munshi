import {
  GAP, cite, courtBlock, derived, fill, v, val, words, type Para, type RenderedDoc, type Seg, type TemplateCtx,
} from "./base";
import { fmtDot } from "../law/dates";

const DEFAULT_RELATIONSHIP_DEPONENT =
  "यह कि शपथकर्ता एवं अभियुक्त एक-दूसरे से पूर्व परिचित हैं। अभियुक्त ने {{debtNature}} हेतु शपथकर्ता से {{amount}} ({{amountWords}}) की धनराशि उधार ली थी तथा उसे शीघ्र लौटाने का आश्वासन दिया था।";

/**
 * Complainant's evidence on affidavit under S.145 NI Act.
 * Mirrors the complaint's facts paragraph by paragraph, then the deponent's
 * signature, verification, identification by the advocate and the oath attestation.
 */
export function affidavit145(ctx: TemplateCtx): RenderedDoc {
  const { lim, c } = ctx;
  const p = "afd";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const place = val(ctx, "courtDistrict") ?? "लखनऊ";
  const relationship =
    c.docs.find((d) => d.kind === "affidavit")?.ai?.relationship ??
    c.docs.find((d) => d.kind === "complaint")?.ai?.relationship;

  const paras: Para[] = [
    ...courtBlock(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: ["परिवादी का साक्ष्य शपथ पत्र अंतर्गत ", cite("NI-145", "धारा 145"), " परक्राम्य लिखत अधिनियम, 1881"],
    },
    {
      id: `${p}-deponent`, kind: "salute",
      segs: [
        "मैं, ", v(ctx, "complainantName"), `, आयु लगभग ${GAP} वर्ष, पुत्र श्री `, v(ctx, "complainantFather"),
        ", निवासी ", v(ctx, "complainantAddress"), `, व्यवसाय ${GAP}, शपथपूर्वक निम्नलिखित कथन करता हूँ :—`,
      ],
    },
    body("competent", [
      "यह कि शपथकर्ता उपरोक्त परिवाद में परिवादी है तथा परिवाद के समस्त तथ्यों से भली-भाँति परिचित है, अतः यह शपथ पत्र देने हेतु सक्षम है।",
    ]),
    body("rel", relationship ? [{ ai: true, segs: fill(relationship, ctx) }] : fill(DEFAULT_RELATIONSHIP_DEPONENT, ctx)),
    body("cheque", [
      "यह कि उक्त विधिक रूप से प्रवर्तनीय ऋण के उन्मोचन हेतु अभियुक्त ने शपथकर्ता के पक्ष में चेक संख्या ",
      v(ctx, "chequeNo"), ", दिनांक ", v(ctx, "chequeDate"), ", राशि ", v(ctx, "amount"), " (", words(ctx), "), ",
      v(ctx, "draweeBank"), " पर आहरित, अपने हस्ताक्षर से जारी किया।",
    ]),
    body("dishonour", [
      "यह कि शपथकर्ता ने उक्त चेक को दिनांक ", v(ctx, "presentedDate"), " को अपने बैंक ", v(ctx, "payeeBank"),
      " में भुगतान हेतु प्रस्तुत किया, जो दिनांक ", v(ctx, "memoDate"), " को “", v(ctx, "dishonourReason"),
      "” टिप्पणी के साथ अनादरित होकर वापस आ गया, जिसकी सूचना शपथकर्ता को दिनांक ", v(ctx, "memoReceivedDate"), " को प्राप्त हुई।",
    ]),
    body("notice", [
      "यह कि शपथकर्ता ने अपने अधिवक्ता के माध्यम से दिनांक ", v(ctx, "noticeSentDate"),
      " को अभियुक्त को पंजीकृत डाक/स्पीड पोस्ट द्वारा विधिक नोटिस प्रेषित कर चेक की राशि की माँग की, जो अभियुक्त को दिनांक ",
      v(ctx, "noticeServedDate"), " को तामील हो गया।",
    ]),
    body("default", [
      "यह कि नोटिस तामील होने के पंद्रह दिवस की अवधि, जो दिनांक ", derived(lim.paymentEnds, "noticeServedDate"),
      " को समाप्त हुई, के भीतर अभियुक्त ने चेक की राशि का भुगतान नहीं किया।",
    ]),
    body("exhibits", [
      "यह कि मूल चेक संख्या ", v(ctx, "chequeNo"), ", बैंक का अनादरण ज्ञापन (रिटर्न मेमो) दिनांक ", v(ctx, "memoDate"),
      ", विधिक नोटिस की प्रति दिनांक ", v(ctx, "noticeSentDate"),
      " तथा डाक रसीद एवं ट्रैकिंग रिपोर्ट इस परिवाद में दाखिल हैं, जिन्हें शपथकर्ता सिद्ध करता है। इन्हें प्रदर्श के रूप में चिह्नित किया जाए।",
    ]),
    body("offence", [
      "यह कि अभियुक्त ने ", cite("NI-138", "धारा 138"),
      " परक्राम्य लिखत अधिनियम, 1881 के अंतर्गत दंडनीय अपराध कारित किया है, जिसके लिए वह दंडित किए जाने योग्य है।",
    ]),
  ];
  const last = n;

  paras.push(
    { id: `${p}-dep-sign`, kind: "sign", segs: [""], right: [["शपथकर्ता"], [v(ctx, "complainantName")]] },
    { id: `${p}-verify-h`, kind: "head", segs: ["सत्यापन"] },
    {
      id: `${p}-verify`, kind: "verify",
      segs: [
        "मैं, ", v(ctx, "complainantName"), `, उपरोक्त शपथकर्ता, सत्यापित करता हूँ कि इस शपथ पत्र के प्रस्तर 1 से ${last}`,
        " तक में वर्णित कथन मेरी निजी जानकारी में सत्य एवं सही हैं। इसका कोई भाग असत्य नहीं है और न ही इसमें कोई तथ्य छिपाया गया है। ईश्वर मेरी सहायता करे।\n",
        `आज दिनांक ${fmtDot(ctx.asOf)} को ${place} में सत्यापित किया।`,
      ],
    },
    { id: `${p}-ver-sign`, kind: "sign", segs: [""], right: [["शपथकर्ता"], [v(ctx, "complainantName")]] },
    { id: `${p}-ident-h`, kind: "head", segs: ["पहचान"] },
    {
      id: `${p}-ident`, kind: "verify",
      segs: ["शपथकर्ता, जिसने मेरे समक्ष हस्ताक्षर किए हैं, की पहचान मेरे द्वारा की जाती है।"],
    },
    {
      id: `${p}-ident-sign`, kind: "sign", segs: [""],
      right: [[ctx.advocate.name], ["अधिवक्ता"], [`पंजीकरण सं. ${ctx.advocate.enrolment}`]],
    },
    {
      id: `${p}-oath`, kind: "verify",
      segs: [
        `शपथकर्ता ने आज दिनांक ${GAP} को समय ${GAP} बजे मेरे समक्ष शपथ ली / सत्यनिष्ठा से प्रतिज्ञान किया, जिसकी पहचान उपरोक्त अधिवक्ता द्वारा की गई।`,
      ],
    },
    { id: `${p}-oath-sign`, kind: "sign", segs: [""], right: [["शपथ आयुक्त / नोटरी"]] },
  );

  return { kind: "affidavit", title: "साक्ष्य शपथ पत्र", titleEn: "Evidence affidavit · S.145", paras };
}
