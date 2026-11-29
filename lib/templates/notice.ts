import { cite, fill, v, words, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "./base";
import { fmtDot } from "../law/dates";

/** Statutory demand notice under S.138(b) NI Act, sent by the advocate. */
export function legalNotice(ctx: TemplateCtx): RenderedDoc {
  const p = "ntc";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });

  const paras: Para[] = [
    { id: `${p}-title`, kind: "court", segs: ["विधिक नोटिस"] },
    { id: `${p}-mode`, kind: "meta", segs: [`पंजीकृत डाक / स्पीड पोस्ट द्वारा\t\tदिनांक : ${fmtDot(ctx.asOf)}`] },
    {
      id: `${p}-to`, kind: "to",
      segs: ["सेवा में,\n", v(ctx, "accusedName"), "\nपुत्र श्री ", v(ctx, "accusedFather"), "\nनिवासी ", v(ctx, "accusedAddress")],
    },
    {
      id: `${p}-subject`, kind: "title",
      segs: [
        "विषय : चेक संख्या ", v(ctx, "chequeNo"), " दिनांक ", v(ctx, "chequeDate"), ", राशि ", v(ctx, "amount"),
        " के अनादरण के संबंध में ", cite("NI-138", "धारा 138"), " परक्राम्य लिखत अधिनियम, 1881 के अंतर्गत विधिक नोटिस।",
      ],
    },
    {
      id: `${p}-salute`, kind: "salute",
      segs: [
        "महोदय,\nमैं अपने मुवक्किल ", v(ctx, "complainantName"), " पुत्र श्री ", v(ctx, "complainantFather"),
        ", निवासी ", v(ctx, "complainantAddress"), " के निर्देशानुसार आपको निम्नलिखित विधिक नोटिस देती हूँ :—",
      ],
    },
    body("debt", fill("यह कि आपने {{debtNature}} हेतु मेरे मुवक्किल से {{amount}} ({{amountWords}}) की धनराशि प्राप्त की थी।", ctx)),
    body("cheque", [
      "यह कि उक्त देनदारी के उन्मोचन में आपने चेक संख्या ", v(ctx, "chequeNo"), ", दिनांक ", v(ctx, "chequeDate"), ", ",
      v(ctx, "draweeBank"), " पर आहरित, मेरे मुवक्किल को प्रदान किया।",
    ]),
    body("dishonour", [
      "यह कि मेरे मुवक्किल द्वारा उक्त चेक दिनांक ", v(ctx, "presentedDate"), " को ", v(ctx, "payeeBank"),
      " में प्रस्तुत किए जाने पर वह दिनांक ", v(ctx, "memoDate"), " को “", v(ctx, "dishonourReason"),
      "” टिप्पणी के साथ अनादरित हो गया, जिसकी सूचना मेरे मुवक्किल को दिनांक ", v(ctx, "memoReceivedDate"), " को प्राप्त हुई।",
    ]),
    body("demand", [
      "अतः इस नोटिस के माध्यम से आपसे माँग की जाती है कि नोटिस प्राप्ति के पंद्रह दिवस के भीतर चेक की राशि ", v(ctx, "amount"),
      " (", words(ctx), ") मेरे मुवक्किल को अदा करें, अन्यथा मेरे मुवक्किल आपके विरुद्ध ", cite("NI-138", "धारा 138"), " एवं ",
      cite("NI-142", "धारा 142"),
      " परक्राम्य लिखत अधिनियम के अंतर्गत सक्षम न्यायालय में परिवाद प्रस्तुत करने हेतु बाध्य होंगे, जिसके समस्त हर्जे-खर्चे के लिए आप स्वयं उत्तरदायी होंगे।",
    ]),
    {
      id: `${p}-sign`, kind: "sign", segs: ["प्रति : मुवक्किल हेतु"],
      right: [[ctx.advocate.name], ["अधिवक्ता"], [ctx.advocate.chamber]],
    },
  ];
  return { kind: "notice", title: "विधिक नोटिस", titleEn: "Legal notice · S.138(b)", paras };
}
