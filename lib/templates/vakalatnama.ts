import { cite, courtBlock, v, val, type Para, type RenderedDoc, type Seg, type TemplateCtx } from "./base";
import { fmtDot } from "../law/dates";

/** Vakalatnama by the complainant appointing the advocate, in the usual UP district-court form. */
export function vakalatnama(ctx: TemplateCtx): RenderedDoc {
  const { advocate } = ctx;
  const p = "vkl";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const place = val(ctx, "courtDistrict") ?? "लखनऊ";

  const paras: Para[] = [
    { id: `${p}-head`, kind: "court", segs: ["वकालतनामा"] },
    ...courtBlock(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: ["परिवाद अंतर्गत ", cite("NI-138", "धारा 138"), " परक्राम्य लिखत अधिनियम, 1881"],
    },
    {
      id: `${p}-appoint`, kind: "salute",
      segs: [
        "मैं, ", v(ctx, "complainantName"), " पुत्र श्री ", v(ctx, "complainantFather"), ", निवासी ", v(ctx, "complainantAddress"),
        `, उपरोक्त परिवाद में परिवादी, एतद्द्वारा ${advocate.name}, अधिवक्ता (पंजीकरण सं. ${advocate.enrolment}), ${advocate.chamber}`,
        ", को उपरोक्त परिवाद में अपनी ओर से पैरवी हेतु अपना अधिवक्ता नियुक्त करता हूँ तथा उन्हें निम्नलिखित कार्यों हेतु अधिकृत करता हूँ :—",
      ],
    },
    body("appear", [
      "यह कि उक्त अधिवक्ता इस माननीय न्यायालय में, अथवा जिस न्यायालय में यह परिवाद अंतरित हो, मेरी ओर से उपस्थित होकर पैरवी, अभिवचन एवं बहस करेंगे।",
    ]),
    body("file", [
      "यह कि उक्त अधिवक्ता परिवाद, प्रार्थना पत्र, शपथ पत्र, सूची साक्ष्य, आपत्ति एवं अन्य आवश्यक अभिलेख तैयार कर दाखिल करेंगे तथा जहाँ विधि अनुमति दे, मेरी ओर से उन पर हस्ताक्षर करेंगे।",
    ]),
    body("witness", [
      "यह कि उक्त अधिवक्ता साक्षियों को तलब कराने, अभिलेख प्रस्तुत करने तथा साक्षियों का परीक्षण एवं प्रतिपरीक्षण करने हेतु अधिकृत होंगे।",
    ]),
    body("compromise", [
      "यह कि उक्त अधिवक्ता परिवाद वापस लेने अथवा समझौता करने, जिसमें ", cite("NI-147", "धारा 147"),
      " परक्राम्य लिखत अधिनियम के अंतर्गत अपराध का शमन भी सम्मिलित है, का कार्य केवल मेरी लिखित सहमति से ही करेंगे।",
    ]),
    body("receive", [
      "यह कि उक्त अधिवक्ता मेरी ओर से नोटिस, समन, अभिलेख, आदेशों की प्रतियाँ एवं प्रमाणित प्रतिलिपियाँ प्राप्त करने तथा दाखिल अभिलेख वापस लेने हेतु अधिकृत होंगे।",
    ]),
    body("engage", [
      "यह कि उक्त अधिवक्ता आवश्यकता होने पर इस परिवाद में मेरी ओर से पैरवी हेतु किसी अन्य अधिवक्ता को नियुक्त कर सकेंगे।",
    ]),
    body("ratify", [
      "यह कि उक्त अधिवक्ता अथवा उनके द्वारा नियुक्त अधिवक्ता द्वारा इस प्राधिकार के अंतर्गत किए गए समस्त कार्य मुझे स्वीकार होंगे, मानो वे मेरे द्वारा स्वयं किए गए हों।",
    ]),
    {
      id: `${p}-close`, kind: "verify",
      segs: ["अतः यह वकालतनामा मैंने पढ़कर / पढ़वाकर एवं भली-भाँति समझकर अपनी स्वेच्छा से हस्ताक्षरित कर दिया कि प्रमाण रहे और समय पर काम आए।"],
    },
    { id: `${p}-stamp`, kind: "annex", segs: ["अधिवक्ता कल्याण निधि स्टाम्प नियमानुसार चस्पा।"] },
    {
      id: `${p}-sign`, kind: "sign",
      segs: [`स्थान : ${place}\nदिनांक : ${fmtDot(ctx.asOf)}`],
      right: [["हस्ताक्षर मुवक्किल"], [v(ctx, "complainantName")], ["परिवादी"]],
    },
    { id: `${p}-accept-h`, kind: "head", segs: ["स्वीकृति"] },
    {
      id: `${p}-accept`, kind: "sign",
      segs: [`दिनांक : ${fmtDot(ctx.asOf)}`],
      right: [["स्वीकार किया"], [advocate.name], ["अधिवक्ता"], [`पंजीकरण सं. ${advocate.enrolment}`], [advocate.chamber]],
    },
  ];

  return { kind: "vakalatnama", title: "वकालतनामा", titleEn: "Vakalatnama", paras };
}
