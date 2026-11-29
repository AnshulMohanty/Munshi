/**
 * Turns a dictated delay reason ("Client 25 November se 5 December tak hospital mein tha")
 * into one formal Hindi clause for the condonation application.
 * Offline fallback; with an AI key the model writes this instead.
 */
import { fmtDot, type ISODate } from "../law/dates";
import { findDates, resolveDate } from "../law/spoken";

export function formalDelayReason(said: string, asOf: ISODate): string {
  const s = said.toLowerCase();
  const mentions = findDates(said);
  const dates = mentions
    .map((m) => resolveDate(m, { asOf, prefer: "past" }))
    .filter((d): d is ISODate => !!d);
  const from = dates[0] ?? null;
  const to = dates[1] ?? null;
  const span = from && to ? `दिनांक ${fmtDot(from)} से ${fmtDot(to)} तक ` : from ? `दिनांक ${fmtDot(from)} से ` : "";

  const advocateSelf = /(^|\s)(main|mai|mein bimar|mujhe|मैं|मुझे)(\s|$)/.test(s) && !/client|mu?vakkil|क्लाइंट|मुवक्किल/.test(s);
  const subj = advocateSelf ? "परिवादी के अधिवक्ता" : "परिवादी";
  const tail = advocateSelf
    ? ", जिस कारण परिवाद समय पर प्रस्तुत नहीं किया जा सका"
    : ", जिस कारण वह परिवाद हेतु आवश्यक निर्देश एवं अभिलेख समय पर उपलब्ध नहीं करा सका";
  const verb = advocateSelf ? "रहे" : "रहा";

  if (/hospital|admit|bhart[ie]|icu|operation|अस्पताल|भर्ती/.test(s)) {
    return `${subj} ${span}गंभीर अस्वस्थता के कारण अस्पताल में भर्ती ${verb}${tail}`;
  }
  if (/bimar|beemar|sick|bukhar|fever|बीमार|अस्वस्थ/.test(s)) {
    return `${subj} ${span}गंभीर रूप से अस्वस्थ ${verb}${tail}`;
  }
  if (/accident|durghatna|chot|दुर्घटना|चोट/.test(s)) {
    return `${subj} ${span}दुर्घटना में घायल होने के कारण उपचाराधीन ${verb}${tail}`;
  }
  if (/death|maut|dehant|guzar|nidhan|निधन|देहांत|मृत्यु/.test(s)) {
    return `${subj} के परिवार में निकट संबंधी का निधन हो जाने के कारण ${subj} ${span}शोकाकुल ${verb}${tail}`;
  }
  if (/bahar|out of station|gaon|village|travel|बाहर|गाँव|गांव/.test(s)) {
    return `${subj} ${span}अपरिहार्य पारिवारिक कारणों से नगर से बाहर ${verb}${tail}`;
  }
  return `${subj} के नियंत्रण से बाहर की परिस्थितियों के कारण ${span}परिवाद समय पर प्रस्तुत नहीं किया जा सका (परिवादी के अनुसार : “${said.trim()}”)`;
}
