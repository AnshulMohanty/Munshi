import {
  cite, courtBlock, derived, fill, signBlock, v, type Para, type RenderedDoc, type Seg, type TemplateCtx,
} from "./base";
import { HI_NUMBERS } from "../law/hindi";
import { fmtDot } from "../law/dates";

/** Application for condonation of delay — proviso to S.142(1)(b) NI Act. */
export function condonation(ctx: TemplateCtx): RenderedDoc {
  const { lim, c } = ctx;
  const p = "cnd";
  let n = 0;
  const body = (id: string, segs: Seg[]): Para => ({ id: `${p}-${id}`, kind: "body", n: ++n, segs });
  const days = lim.verdict.state === "late" ? lim.verdict.days : 0;
  const daysSeg: Seg = { f: "noticeServedDate", t: `${days} (${HI_NUMBERS[days] ?? days})` };
  const aiReason = c.docs.find((d) => d.kind === "condonation")?.ai?.reason;

  const reasonSegs: Seg[] = aiReason
    ? [{ ai: true, segs: fill(aiReason, ctx) }]
    : c.delayReason
      ? ["यह कि उक्त विलंब का कारण यह है कि ", c.delayReason.hi, "।"]
      : ["यह कि उक्त विलंब का कारण यह है कि ", { blank: "noticeServedDate", t: "[विलंब का कारण — अधिवक्ता से पूछा जा रहा है]" }, "।"];

  const paras: Para[] = [
    ...courtBlock(ctx, p),
    {
      id: `${p}-title`, kind: "title",
      segs: [
        "प्रार्थना पत्र अंतर्गत ", cite("NI-142", "धारा 142(1)(ख)"),
        " का परंतुक, परक्राम्य लिखत अधिनियम, 1881 — परिवाद प्रस्तुत करने में हुए विलंब को क्षमा किए जाने हेतु",
      ],
    },
    { id: `${p}-salute`, kind: "salute", segs: ["महोदय,\nपरिवादी निम्नलिखित निवेदन करता है :—"] },
    body("filed", [
      "यह कि परिवादी द्वारा अभियुक्त के विरुद्ध ", cite("NI-138", "धारा 138"),
      " परक्राम्य लिखत अधिनियम, 1881 के अंतर्गत परिवाद इस माननीय न्यायालय के समक्ष प्रस्तुत किया जा रहा है।",
    ]),
    body("dates", [
      "यह कि अभियुक्त को विधिक नोटिस दिनांक ", v(ctx, "noticeServedDate"), " को तामील हुआ, भुगतान की पंद्रह दिवस की अवधि दिनांक ",
      derived(lim.paymentEnds, "noticeServedDate"), " को समाप्त हुई तथा वाद-कारण दिनांक ",
      derived(lim.causeOfAction, "noticeServedDate"), " को उत्पन्न हुआ। परिवाद प्रस्तुत करने की अंतिम तिथि दिनांक ",
      derived(lim.effectiveLastDate, "noticeServedDate"), " थी।",
    ]),
    body("delay", [
      "यह कि परिवाद दिनांक ", fmtDot(ctx.asOf), " को प्रस्तुत किया जा रहा है, जिसमें ", daysSeg, " दिवस का विलंब हुआ है।",
    ]),
    body("reason", reasonSegs),
    body("bona", [
      "यह कि विलंब न तो जानबूझकर किया गया है और न ही परिवादी की किसी लापरवाही के कारण हुआ है। परिवादी के पास विलंब का पर्याप्त कारण है तथा विलंब क्षमा न किए जाने की दशा में परिवादी को अपूरणीय क्षति होगी।",
    ]),
    { id: `${p}-prayer-h`, kind: "head", segs: ["प्रार्थना"] },
    {
      id: `${p}-prayer`, kind: "prayer",
      segs: [
        "अतः श्रीमान जी से विनम्र प्रार्थना है कि न्यायहित में परिवाद प्रस्तुत करने में हुए ", daysSeg,
        " दिवस के विलंब को क्षमा कर परिवाद को सुनवाई हेतु स्वीकार करने की कृपा करें।",
      ],
    },
    signBlock(ctx, p),
    {
      id: `${p}-annex`, kind: "annex",
      segs: [c.delayReason?.said.match(/hospital|अस्पताल|admit|bimar|beemar|बीमार/i)
        ? "संलग्न : शपथ पत्र एवं चिकित्सीय अभिलेख (डिस्चार्ज सारांश)"
        : "संलग्न : शपथ पत्र"],
    },
  ];
  return { kind: "condonation", title: "विलंब क्षमा प्रार्थना पत्र", titleEn: "Delay condonation", paras };
}
