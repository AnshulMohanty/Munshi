import {
  GAP, cite, courtBlock, signBlock, v, val, words, type Para, type RenderedDoc, type Seg, type TemplateCtx,
} from "./base";
import { amountToHindiWords, formatINR } from "../law/hindi";
import { fmtDot } from "../law/dates";

/** S.143A(2): interim compensation shall not exceed twenty per cent of the cheque amount. */
export function interimCap(amount: number): number {
  return Math.floor((amount * 20) / 100);
}

/** 20% of the cheque amount as a figure, tied to the amount field. */
export function interimFigure(ctx: TemplateCtx): Seg {
  const raw = val(ctx, "amount");
  if (!raw || !Number.isFinite(Number(raw))) return { blank: "amount", t: GAP };
  return { f: "amount", t: `₹${formatINR(interimCap(Number(raw)))}/-` };
}

function interimWordsHi(ctx: TemplateCtx): Seg {
  const raw = val(ctx, "amount");
  if (!raw || !Number.isFinite(Number(raw))) return { blank: "amount", t: GAP };
  return { f: "amount", t: amountToHindiWords(interimCap(Number(raw))) };
}

/**
 * Application for interim compensation under S.143A NI Act.
 * Lies once the accused pleads not guilty in a summary or summons trial (S.143A(1)(a)),
 * so the plea date and the date of the application are left for the advocate.
 */
export function interim143A(ctx: TemplateCtx): RenderedDoc {
  const { c } = ctx;
  const p = "itm";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const filed = c.filedOn ? fmtDot(c.filedOn) : GAP;

  const paras: Para[] = [
    ...courtBlock(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: [
        "प्रार्थना पत्र अंतर्गत ", cite("NI-143A", "धारा 143क"),
        " परक्राम्य लिखत अधिनियम, 1881 — अभियुक्त से अंतरिम प्रतिकर दिलाए जाने हेतु",
      ],
    },
    { id: `${p}-salute`, kind: "salute", segs: ["महोदय,\nपरिवादी निम्नलिखित निवेदन करता है :—"] },
    body("filed", [
      "यह कि परिवादी द्वारा अभियुक्त के विरुद्ध ", cite("NI-138", "धारा 138"),
      ` परक्राम्य लिखत अधिनियम, 1881 के अंतर्गत परिवाद दिनांक ${filed} को इस माननीय न्यायालय के समक्ष प्रस्तुत किया गया है, जो वर्तमान में विचाराधीन है।`,
    ]),
    body("cheque", [
      "यह कि अभियुक्त ने विधिक रूप से प्रवर्तनीय ऋण के उन्मोचन हेतु परिवादी के पक्ष में चेक संख्या ", v(ctx, "chequeNo"),
      ", दिनांक ", v(ctx, "chequeDate"), ", राशि ", v(ctx, "amount"), " (", words(ctx), "), ", v(ctx, "draweeBank"),
      " पर आहरित, अपने हस्ताक्षर से जारी किया, जो दिनांक ", v(ctx, "memoDate"), " को “", v(ctx, "dishonourReason"),
      "” टिप्पणी के साथ अनादरित हो गया।",
    ]),
    body("notice", [
      "यह कि दिनांक ", v(ctx, "noticeServedDate"),
      " को विधिक नोटिस तामील हो जाने के उपरांत भी अभियुक्त ने निर्धारित पंद्रह दिवस की अवधि में चेक की राशि का भुगतान नहीं किया।",
    ]),
    body("plea", [
      `यह कि अभियुक्त इस माननीय न्यायालय के समक्ष उपस्थित हुआ तथा दिनांक ${GAP} को अभियोग का सार बताए जाने पर अभियुक्त ने अपराध स्वीकार नहीं किया एवं विचारण की माँग की।`,
    ]),
    body("law", [
      "यह कि ", cite("NI-143A", "धारा 143क(1)(क)"),
      " के अनुसार संक्षिप्त विचारण अथवा समन मामले में अभियुक्त द्वारा परिवाद में लगाए गए अभियोग के प्रति दोषी न होने का अभिवचन किए जाने पर यह माननीय न्यायालय चेक के आहर्ता को परिवादी को अंतरिम प्रतिकर अदा करने का आदेश दे सकता है, जो ",
      cite("NI-143A", "धारा 143क(2)"), " के अनुसार चेक की राशि के बीस प्रतिशत से अधिक नहीं होगा।",
    ]),
    body("prima", [
      "यह कि चेक अभियुक्त के हस्ताक्षर से जारी किया गया है तथा ", cite("NI-139", "धारा 139"),
      " परक्राम्य लिखत अधिनियम के अंतर्गत, जब तक कि विपरीत साबित न किया जाए, यह उपधारणा परिवादी के पक्ष में है कि चेक ऋण अथवा अन्य दायित्व के उन्मोचन हेतु प्राप्त किया गया था। परिवादी का प्रथम दृष्टया मामला सुदृढ़ है।",
    ]),
    body("loss", [
      "यह कि परिवादी चेक के अनादरण की तिथि से अपनी धनराशि से वंचित है तथा विचारण के निस्तारण में समय लगना संभावित है। अंतरिम प्रतिकर न दिलाए जाने की दशा में परिवादी को निरंतर आर्थिक क्षति होती रहेगी।",
    ]),
    body("sum", [
      "यह कि चेक की राशि ", v(ctx, "amount"), " का बीस प्रतिशत ", interimFigure(ctx), " (", interimWordsHi(ctx), ") होता है।",
    ]),
    { id: `${p}-prayer-h`, kind: "head", segs: ["प्रार्थना"] },
    {
      id: `${p}-prayer`, kind: "prayer",
      segs: [
        "अतः श्रीमान जी से विनम्र प्रार्थना है कि अभियुक्त को आदेशित किया जाए कि वह ", cite("NI-143A", "धारा 143क"),
        " के अंतर्गत चेक राशि के बीस प्रतिशत, अर्थात ", interimFigure(ctx), " (", interimWordsHi(ctx),
        "), अंतरिम प्रतिकर के रूप में आदेश की तिथि से साठ दिवस के भीतर, जैसा कि ", cite("NI-143A", "धारा 143क(3)"),
        " में प्रावधानित है, परिवादी को अदा करे, तथा अन्य कोई आदेश जो माननीय न्यायालय न्यायहित में उचित समझे, पारित करने की कृपा करें।",
      ],
    },
    signBlock(ctx, p, "complainant", { date: GAP }),
    { id: `${p}-annex`, kind: "annex", segs: ["संलग्न : समर्थन में शपथ पत्र"] },
  ];

  return { kind: "interim", title: "अंतरिम प्रतिकर प्रार्थना पत्र", titleEn: "Interim compensation · S.143A", paras };
}
