import {
  cite, courtBlock, derived, fill, signBlock, v, words, type Para, type RenderedDoc, type Seg, type TemplateCtx,
} from "./base";
import { HI_NUMBERS } from "../law/hindi";

export const DEFAULT_RELATIONSHIP =
  "यह कि परिवादी एवं अभियुक्त एक-दूसरे से पूर्व परिचित हैं। अभियुक्त ने {{debtNature}} हेतु परिवादी से {{amount}} ({{amountWords}}) की धनराशि उधार ली थी तथा उसे शीघ्र लौटाने का आश्वासन दिया था।";

/** Complaint under S.138 r/w S.142 NI Act, filed under S.223 BNSS. */
export function complaint138(ctx: TemplateCtx): RenderedDoc {
  const { lim } = ctx;
  const doc = ctx.c.docs.find((d) => d.kind === "complaint");
  const relationship = doc?.ai?.relationship;
  const p = "cmp";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });

  const late = lim.verdict.state === "late";
  const delay = lim.verdict.days;

  const paras: Para[] = [
    ...courtBlock(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: [
        "परिवाद पत्र अंतर्गत ", cite("NI-138", "धारा 138"), " सहपठित ", cite("NI-142", "धारा 142"),
        " परक्राम्य लिखत अधिनियम, 1881 एवं ",
        { law: "CrPC 200 → BNSS 223", t: "धारा 223 भारतीय नागरिक सुरक्षा संहिता, 2023" },
      ],
    },
    { id: `${p}-salute`, kind: "salute", segs: ["महोदय,\nपरिवादी निम्नलिखित निवेदन करता है :—"] },
    body("rel", relationship ? [{ ai: true, segs: fill(relationship, ctx) }] : fill(DEFAULT_RELATIONSHIP, ctx)),
    body("cheque", [
      "यह कि उक्त विधिक रूप से प्रवर्तनीय ऋण के उन्मोचन हेतु अभियुक्त ने परिवादी के पक्ष में चेक संख्या ",
      v(ctx, "chequeNo"), ", दिनांक ", v(ctx, "chequeDate"), ", राशि ", v(ctx, "amount"), " (", words(ctx), "), ",
      v(ctx, "draweeBank"), " पर आहरित, अपने हस्ताक्षर से जारी किया।",
    ]),
    body("dishonour", [
      "यह कि परिवादी ने उक्त चेक को दिनांक ", v(ctx, "presentedDate"), " को अपने बैंक ", v(ctx, "payeeBank"),
      " में भुगतान हेतु प्रस्तुत किया, जो दिनांक ", v(ctx, "memoDate"), " को “", v(ctx, "dishonourReason"),
      "” टिप्पणी के साथ अनादरित होकर वापस आ गया, जिसकी सूचना परिवादी को दिनांक ", v(ctx, "memoReceivedDate"), " को प्राप्त हुई।",
    ]),
    body("notice", [
      "यह कि परिवादी ने अपने अधिवक्ता के माध्यम से दिनांक ", v(ctx, "noticeSentDate"),
      " को अभियुक्त को पंजीकृत डाक/स्पीड पोस्ट द्वारा विधिक नोटिस प्रेषित कर चेक की राशि की माँग की, जो अभियुक्त को दिनांक ",
      v(ctx, "noticeServedDate"), " को तामील हो गया।",
    ]),
    body("default", [
      "यह कि नोटिस तामील होने के पंद्रह दिवस की अवधि, जो दिनांक ", derived(lim.paymentEnds, "noticeServedDate"),
      " को समाप्त हुई, के भीतर अभियुक्त ने चेक की राशि का भुगतान नहीं किया। अतः अभियुक्त ने ", cite("NI-138", "धारा 138"),
      " परक्राम्य लिखत अधिनियम, 1881 के अंतर्गत दंडनीय अपराध कारित किया है।",
    ]),
    body("limitation", [
      "यह कि वाद-कारण दिनांक ", derived(lim.causeOfAction, "noticeServedDate"), " को उत्पन्न हुआ। ",
      ...(late
        ? [
            "परिवाद प्रस्तुत करने में हुए ", { f: "noticeServedDate" as const, t: `${delay} (${HI_NUMBERS[delay] ?? delay})` },
            " दिवस के विलंब को क्षमा किए जाने हेतु पृथक प्रार्थना पत्र ", cite("NI-142", "धारा 142(1)(ख)"),
            " के परंतुक के अंतर्गत इस परिवाद के साथ प्रस्तुत है।",
          ]
        : [
            "यह परिवाद ", cite("NI-142", "धारा 142(1)(ख)"), " में निर्धारित एक माह की अवधि के भीतर प्रस्तुत किया जा रहा है।",
          ]),
    ]),
    body("jurisdiction", [
      "यह कि परिवादी का बैंक खाता ", v(ctx, "payeeBank"),
      " में है, जहाँ चेक संग्रहण हेतु प्रस्तुत किया गया, जो इस माननीय न्यायालय के क्षेत्राधिकार में स्थित है। अतः ",
      cite("NI-142", "धारा 142(2)(क)"), " के अनुसार इस न्यायालय को परिवाद की सुनवाई का क्षेत्राधिकार प्राप्त है।",
    ]),
    body("affidavit", [
      "यह कि परिवादी अपने कथनों के समर्थन में ", cite("NI-145", "धारा 145"),
      " परक्राम्य लिखत अधिनियम के अंतर्गत शपथ पत्र तथा संलग्नक सूची में वर्णित मूल अभिलेख प्रस्तुत कर रहा है।",
    ]),
    { id: `${p}-prayer-h`, kind: "head", segs: ["प्रार्थना"] },
    {
      id: `${p}-prayer`, kind: "prayer",
      segs: [
        "अतः श्रीमान जी से विनम्र प्रार्थना है कि अभियुक्त को ", cite("NI-138", "धारा 138"),
        " परक्राम्य लिखत अधिनियम, 1881 के अंतर्गत तलब कर विधि अनुसार विचारण कर दंडित किया जाए तथा अर्थदंड की राशि में से परिवादी को समुचित प्रतिकर दिलाया जाए। साथ ही ",
        cite("NI-143A", "धारा 143क"), " के अंतर्गत चेक राशि के बीस प्रतिशत तक अंतरिम प्रतिकर दिलाए जाने की कृपा करें।",
      ],
    },
    signBlock(ctx, p),
    { id: `${p}-verify-h`, kind: "head", segs: ["सत्यापन"] },
    {
      id: `${p}-verify`, kind: "verify",
      segs: [
        "मैं, ", v(ctx, "complainantName"), ", उपरोक्त परिवादी, सत्यापित करता हूँ कि इस परिवाद पत्र के प्रस्तर 1 से ", String(n),
        " में वर्णित तथ्य मेरी निजी जानकारी एवं विश्वास में सत्य एवं सही हैं। इसमें कुछ भी असत्य नहीं है और न ही कुछ छिपाया गया है।",
      ],
    },
    { id: `${p}-annex-h`, kind: "head", segs: ["संलग्नक सूची"] },
    {
      id: `${p}-annex`, kind: "annex",
      segs: [
        "1. मूल चेक संख्या ", v(ctx, "chequeNo"), "\n",
        "2. बैंक का अनादरण ज्ञापन (रिटर्न मेमो) दिनांक ", v(ctx, "memoDate"), "\n",
        "3. विधिक नोटिस की प्रति दिनांक ", v(ctx, "noticeSentDate"), "\n",
        "4. डाक रसीद एवं ट्रैकिंग रिपोर्ट\n",
        "5. ", cite("NI-145", "धारा 145"), " के अंतर्गत शपथ पत्र",
      ],
    },
  ];

  return { kind: "complaint", title: "परिवाद पत्र", titleEn: "Complaint · S.138", paras };
}
