/**
 * Landmark Supreme Court judgments on section 138 of the Negotiable Instruments Act, 1881.
 *
 * Every entry was checked against the full judgment text on Indian Kanoon (the `source` URL).
 * `citation` is a report citation confirmed either from Indian Kanoon's "equivalent citations"
 * for that judgment or from a later Supreme Court judgment that cites it. Where no SCC citation
 * could be confirmed, a verified AIR or neutral citation is given instead and labelled as such.
 * `year` is the year of decision, which can differ from the year of the report.
 * Summaries are plain-language notes for practitioners, not headnotes; `hiSummary` is a Hindi
 * summary, not an official translation.
 */

export interface Judgment {
  id: string;
  name: string;
  /** Date of decision, ISO format. */
  decided: string;
  year: number;
  citation?: string;
  bench?: string;
  summary: string;
  hiSummary: string;
  tags: string[];
  source: string;
}

export const JUDGMENTS: Judgment[] = [
  {
    id: "sc-rangappa-2010",
    name: "Rangappa v. Sri Mohan",
    decided: "2010-05-07",
    year: 2010,
    citation: "(2010) 11 SCC 441",
    bench: "Three judges",
    summary:
      "A three-judge bench held that the presumption under section 139 includes the existence of a legally enforceable debt or liability, and disapproved the contrary observation in Krishna Janardhan Bhat (2008). The presumption is rebuttable: the accused may raise a probable defence, and the standard for doing so is preponderance of probabilities, not proof beyond reasonable doubt. In practice the complainant starts with the presumption in its favour, and the accused must bring material that makes the defence probable.",
    hiSummary:
      "तीन न्यायाधीशों की पीठ ने कहा कि धारा 139 की उपधारणा में विधितः प्रवर्तनीय ऋण या दायित्व का अस्तित्व भी शामिल है। यह उपधारणा खंडनीय है; अभियुक्त संभाव्यताओं की प्रबलता के स्तर पर संभाव्य बचाव दिखाकर इसे खंडित कर सकता है।",
    tags: ["presumption", "legally-enforceable-debt", "burden-of-proof", "evidence"],
    source: "https://indiankanoon.org/doc/150051/",
  },
  {
    id: "sc-dashrath-rupsingh-rathod-2014",
    name: "Dashrath Rupsingh Rathod v. State of Maharashtra & Anr.",
    decided: "2014-08-01",
    year: 2014,
    citation: "(2014) 9 SCC 129",
    bench: "Three judges",
    summary:
      "A three-judge bench held that the section 138 offence is committed where the drawee bank dishonours the cheque, so only a court within whose limits the drawee bank is located could try the complaint; sending the notice from, or presenting the cheque at, another place did not confer jurisdiction. Parliament displaced this rule through the Negotiable Instruments (Amendment) Act, 2015 (26 of 2015, w.e.f. 15-6-2015): under section 142(2), a cheque delivered for collection through an account is triable where the branch of the payee's (or holder's) bank that maintains the account is situated, and section 142A validates transfers of pending cases. Cite Dashrath only for the pre-2015 position; for territorial jurisdiction today, apply section 142(2).",
    hiSummary:
      "धारा 138 का अपराध वहां होता है जहां ऊपरवाल बैंक चेक का अनादरण करता है, इसलिए केवल उसी क्षेत्र का न्यायालय परिवाद सुन सकता था। परक्राम्य लिखत (संशोधन) अधिनियम, 2015 ने यह स्थिति बदल दी; अब धारा 142(2) के अनुसार खाते के माध्यम से संग्रहण के लिए दिए गए चेक का परिवाद वहां चलेगा जहां पाने वाले या धारक का खाता रखने वाली बैंक शाखा स्थित है।",
    tags: ["jurisdiction", "territorial-jurisdiction", "amendment-2015"],
    source: "https://indiankanoon.org/doc/100995424/",
  },
  {
    id: "sc-econ-antri-2013",
    name: "Econ Antri Ltd. v. Rom Industries Ltd. & Anr.",
    decided: "2013-08-26",
    year: 2013,
    citation: "(2014) 11 SCC 769",
    bench: "Three judges",
    summary:
      "A three-judge bench held that, in computing the one-month period for filing a complaint under section 142(b), the date on which the cause of action arose must be excluded. It approved Saketh India Ltd. v. India Securities Ltd., (1999) 3 SCC 1, and held that SIL Import USA v. Exim Aides Silk Exporters does not lay down the correct law. In practice, the cause of action arises when the 15-day payment period after service of notice ends without payment, and the month is counted from the next day.",
    hiSummary:
      "धारा 142(ख) की एक मास की अवधि गिनते समय वह तारीख छोड़ दी जाती है जिस दिन वाद हेतुक उद्भूत हुआ; गिनती अगले दिन से होती है। तीन न्यायाधीशों की पीठ ने Saketh India (1999) के निर्णय को सही माना।",
    tags: ["limitation", "computation", "complaint"],
    source: "https://indiankanoon.org/doc/81114425/",
  },
  {
    id: "sc-yogendra-pratap-singh-2014",
    name: "Yogendra Pratap Singh v. Savitri Pandey & Anr.",
    decided: "2014-09-19",
    year: 2014,
    citation: "(2014) 10 SCC 713",
    bench: "Three judges",
    summary:
      "A three-judge bench held that cognizance cannot be taken on a complaint filed before the 15 days allowed to the drawer to pay, after receiving the demand notice, have expired; such a premature complaint is not a complaint in the eye of law and proceedings on it are liable to be quashed. The same complaint cannot be presented again later. The remedy is a fresh complaint, and the Court directed that a fresh complaint filed within one month of the decision in the earlier case will be treated as having its delay condoned under the proviso to section 142(b).",
    hiSummary:
      "मांग-सूचना प्राप्त होने के बाद लेखीवाल को मिले 15 दिन पूरे होने से पहले दायर परिवाद समय-पूर्व है और उस पर संज्ञान नहीं लिया जा सकता। वही परिवाद बाद में दोबारा पेश नहीं हो सकता; नया परिवाद दायर करना होगा और देरी के लिए धारा 142(ख) के परंतुक का सहारा लेना होगा।",
    tags: ["premature", "limitation", "cognizance", "complaint"],
    source: "https://indiankanoon.org/doc/176582397/",
  },
  {
    id: "sc-cc-alavi-haji-2007",
    name: "C.C. Alavi Haji v. Palapetty Muhammed & Anr.",
    decided: "2007-05-18",
    year: 2007,
    citation: "(2007) 6 SCC 555",
    bench: "Three judges",
    summary:
      "A three-judge bench held that when the payee sends the demand notice by registered post to the drawer's correct address, service is presumed under section 27 of the General Clauses Act, 1897, unless the drawer shows he had no knowledge of it; the complaint need not aver that the drawer evaded service. A drawer who claims not to have received the notice can pay the cheque amount within 15 days of receiving the court's summons and ask for the complaint to be rejected. A drawer who does not pay within that time cannot rely on non-receipt of the notice.",
    hiSummary:
      "यदि मांग-सूचना लेखीवाल के सही पते पर रजिस्ट्री डाक से भेजी गई है तो साधारण खंड अधिनियम, 1897 की धारा 27 के अधीन उसकी तामील उपधारित होती है। जो लेखीवाल सूचना न मिलने का दावा करता है, वह न्यायालय का समन मिलने के 15 दिन के भीतर चेक की रकम देकर परिवाद खारिज करा सकता है; ऐसा न करने पर वह सूचना न मिलने का बहाना नहीं ले सकता।",
    tags: ["notice", "service", "deemed-service"],
    source: "https://indiankanoon.org/doc/272690/",
  },
  {
    id: "sc-msr-leathers-2012",
    name: "MSR Leathers v. S. Palaniappan & Anr.",
    decided: "2012-09-26",
    year: 2012,
    citation: "(2013) 1 SCC 177",
    bench: "Three judges",
    summary:
      "A three-judge bench overruled Sadanandan Bhadran v. Madhavan Sunil Kumar, (1998) 6 SCC 514, and held that a prosecution based on a second or successive dishonour of the same cheque is permissible, so long as the requirements of the proviso to section 138 are met for that dishonour. A payee who did not prosecute after an earlier dishonour and notice, for example because the drawer asked for time, can present the cheque again within its validity and, on fresh dishonour, send a fresh notice and file within limitation.",
    hiSummary:
      "तीन न्यायाधीशों की पीठ ने Sadanandan Bhadran (1998) को उलटते हुए कहा कि एक ही चेक के दूसरी या बाद की बार अनादरित होने पर भी अभियोजन हो सकता है, बशर्ते उस अनादरण के लिए धारा 138 के परंतुक की सभी शर्तें पूरी हों।",
    tags: ["notice", "re-presentation", "cause-of-action"],
    source: "https://indiankanoon.org/doc/132373854/",
  },
  {
    id: "sc-meters-and-instruments-2017",
    name: "M/s. Meters and Instruments Private Limited & Anr. v. Kanchan Mehta",
    decided: "2017-10-05",
    year: 2017,
    citation: "(2018) 1 SCC 560",
    bench: "Two judges",
    summary:
      "The Court described the section 138 offence as primarily a civil wrong with a mainly compensatory object, held that such cases should normally be tried summarily, and said compounding should be encouraged at an early stage; it added that a court satisfied that the complainant has been duly compensated may close the proceedings even without the complainant's consent. Applying the principle of section 258 CrPC, it held that the court can discharge the accused once the cheque amount with assessed interest and costs is paid. Caution: the five-judge bench in In Re: Expeditious Trial of Cases under Section 138 (2021) held that section 258 CrPC does not apply to section 138 complaints and that Meters and Instruments does not lay down the correct law on that point.",
    hiSummary:
      "धारा 138 का अपराध मुख्यतः सिविल प्रकृति का है, ऐसे मामलों का सामान्यतः संक्षिप्त विचारण होना चाहिए और शीघ्र शमन को प्रोत्साहन मिलना चाहिए। सावधानी: 2021 में पांच न्यायाधीशों की पीठ ने कहा कि धारा 258 दंड प्रक्रिया संहिता धारा 138 के परिवादों पर लागू नहीं होती, इसलिए इस बिंदु पर यह निर्णय सही विधि नहीं है।",
    tags: ["compounding", "summary-trial", "procedure", "compensation"],
    source: "https://indiankanoon.org/doc/160848531/",
  },
  {
    id: "sc-damodar-prabhu-2010",
    name: "Damodar S. Prabhu v. Sayed Babalal H.",
    decided: "2010-05-03",
    year: 2010,
    citation: "(2010) 5 SCC 663",
    bench: "Three judges",
    summary:
      "A three-judge bench laid down guidelines to encourage early compounding under section 147 through graded costs, deposited with the Legal Services Authority: no costs if compounding is sought at the first or second hearing; 10% of the cheque amount if sought later before the Magistrate; 15% before the Sessions Court or a High Court in revision or appeal; and 20% before the Supreme Court. Caution: in Sanjabij Tari v. Kishore S. Borcar (2025 INSC 1158) the Supreme Court modified these slabs to nil if the cheque amount is paid before defence evidence, 5% if paid after defence evidence but before judgment, 7.5% before the Sessions Court or a High Court, and 10% before the Supreme Court.",
    hiSummary:
      "धारा 147 के अधीन शीघ्र शमन के लिए क्रमिक खर्च तय किए गए: पहली या दूसरी सुनवाई पर कोई खर्च नहीं, बाद में मजिस्ट्रेट के समक्ष 10%, सेशन न्यायालय या उच्च न्यायालय में 15% और उच्चतम न्यायालय में 20%। सावधानी: 2025 में Sanjabij Tari मामले में ये दरें बदलकर 0%, 5%, 7.5% और 10% कर दी गईं।",
    tags: ["compounding", "costs"],
    source: "https://indiankanoon.org/doc/1594211/",
  },
  {
    id: "sc-aneeta-hada-2012",
    name: "Aneeta Hada v. Godfather Travels & Tours Pvt. Ltd.",
    decided: "2012-04-27",
    year: 2012,
    citation: "(2012) 5 SCC 661",
    bench: "Three judges",
    summary:
      "A three-judge bench held that to prosecute directors or other officers under section 141, arraigning the company itself as an accused is imperative, because their liability is vicarious and depends on the company's guilt. It overruled Sheoratan Agarwal, and overruled Anil Hada to the extent it allowed directors to be prosecuted without impleading the company, leaving an exception only where there is a legal impediment to proceeding against the company. In practice, when the cheque is drawn on a company account, make the company an accused along with the officers.",
    hiSummary:
      "धारा 141 के अधीन निदेशकों या अन्य अधिकारियों पर अभियोजन के लिए कंपनी को स्वयं अभियुक्त बनाना अनिवार्य है। कंपनी को पक्षकार बनाए बिना केवल निदेशकों के विरुद्ध परिवाद नहीं चल सकता, जब तक कोई विधिक बाधा न हो।",
    tags: ["company-liability", "vicarious-liability", "parties"],
    source: "https://indiankanoon.org/doc/96973002/",
  },
  {
    id: "sc-bir-singh-2019",
    name: "Bir Singh v. Mukesh Kumar",
    decided: "2019-02-06",
    year: 2019,
    citation: "(2019) 4 SCC 197",
    bench: "Two judges",
    summary:
      "The Court held that a signed blank cheque voluntarily handed over towards some payment attracts the presumption under section 139, even if the amount and other particulars are filled in by the payee, unless the accused leads cogent evidence that it was not issued in discharge of a debt or liability. A fiduciary relationship between payee and drawer (here a tax practitioner and his client) does not take away the presumption. So the defence that the cheque was handed over blank is not enough by itself; it has to be backed by evidence.",
    hiSummary:
      "स्वेच्छा से हस्ताक्षर करके दिया गया खाली चेक, भले ही रकम बाद में पाने वाले ने भरी हो, धारा 139 की उपधारणा को आकर्षित करता है। अभियुक्त को ठोस साक्ष्य से दिखाना होगा कि चेक किसी ऋण या दायित्व के उन्मोचन में नहीं दिया गया था।",
    tags: ["presumption", "blank-cheque", "evidence"],
    source: "https://indiankanoon.org/doc/157736723/",
  },
  {
    id: "sc-in-re-expeditious-trial-2021",
    name: "In Re: Expeditious Trial of Cases under Section 138 of N.I. Act, 1881",
    decided: "2021-04-16",
    year: 2021,
    citation: "(2021) 16 SCC 116",
    bench: "Five judges",
    summary:
      "In a suo motu writ petition, a five-judge bench held that where the accused resides outside the court's territorial jurisdiction an inquiry under section 202 CrPC must be held before summons issue, and that the complainant's witnesses may give evidence in that inquiry on affidavit; it asked High Courts to issue practice directions requiring Magistrates to record reasons before converting a summary trial into a summons trial, and to treat service of summons in one complaint as deemed service in all complaints before the same court arising from the same transaction. It held that a trial court has no inherent power to review or recall the issue of summons (though it can act under section 322 CrPC if it lacks jurisdiction), and that section 258 CrPC does not apply to section 138 complaints. It also recommended an amendment allowing one trial for multiple section 138 offences committed within 12 months.",
    hiSummary:
      "पांच न्यायाधीशों की पीठ ने कहा कि अभियुक्त न्यायालय की अधिकारिता से बाहर रहता हो तो समन से पहले धारा 202 दंड प्रक्रिया संहिता की जांच जरूरी है (साक्ष्य शपथपत्र पर लिया जा सकता है), संक्षिप्त विचारण को समन विचारण में बदलने से पहले कारण लिखे जाएं, और एक ही संव्यवहार के सभी परिवादों में एक समन की तामील पर्याप्त मानी जाए। मजिस्ट्रेट समन जारी करने का आदेश वापस नहीं ले सकता और धारा 258 दंड प्रक्रिया संहिता इन परिवादों पर लागू नहीं होती।",
    tags: ["procedure", "summary-trial", "summons", "cognizance"],
    source: "https://indiankanoon.org/doc/63791523/",
  },
  {
    id: "sc-gj-raja-2019",
    name: "G.J. Raja v. Tejraj Surana",
    decided: "2019-07-30",
    year: 2019,
    citation: "AIR 2019 SC 3817 (no SCC citation confirmed)",
    bench: "Two judges",
    summary:
      "The Court held that section 143A (interim compensation, in force from 1-9-2018) is prospective: it can be invoked only where the section 138 offence was committed after the section came into force, because it creates a new disability for the accused. The interim compensation ordered in that case, where the offence predated the amendment, was set aside and the amount deposited was ordered to be returned with accrued interest.",
    hiSummary:
      "धारा 143क (अंतरिम प्रतिकर) भविष्यलक्षी है; यह केवल उन मामलों में लागू होती है जिनमें धारा 138 का अपराध 1 सितंबर 2018 को यह धारा लागू होने के बाद हुआ।",
    tags: ["interim-compensation", "prospective", "amendment-2018"],
    source: "https://indiankanoon.org/doc/120246503/",
  },
  {
    id: "sc-surinder-singh-deswal-2019",
    name: "Surinder Singh Deswal @ Col. S.S. Deswal & Ors. v. Virender Gandhi",
    decided: "2019-05-29",
    year: 2019,
    citation: "(2019) 11 SCC 341",
    bench: "Two judges",
    summary:
      "The Court held that amended section 148 applies to appeals against conviction under section 138 even where the complaint was filed before the amendment came into force on 1-9-2018, because no substantive right of appeal is taken away. Although section 148 says the appellate court 'may' order a deposit of at least 20% of the fine or compensation, this is generally to be read as a rule, and not ordering the deposit is an exception for which special reasons must be given. The deposit can be ordered on the complainant's application or while deciding the accused's application under section 389 CrPC to suspend the sentence.",
    hiSummary:
      "धारा 148 (अपील में जुर्माने या प्रतिकर का कम से कम 20% जमा) उन अपीलों पर भी लागू है जिनके परिवाद 1 सितंबर 2018 से पहले दायर हुए थे। 'सकेगा' शब्द के बावजूद जमा का आदेश सामान्य नियम है; जमा न कराना अपवाद है, जिसके लिए विशेष कारण दर्ज करने होंगे।",
    tags: ["appeal", "deposit", "amendment-2018"],
    source: "https://indiankanoon.org/doc/172085988/",
  },
  {
    id: "sc-sanjabij-tari-2025",
    name: "Sanjabij Tari v. Kishore S. Borcar & Anr.",
    decided: "2025-09-25",
    year: 2025,
    citation: "2025 INSC 1158 (neutral citation)",
    bench: "Two judges",
    summary:
      "Restoring a conviction, the Court held that once execution of the cheque is admitted the presumptions under sections 118 and 139 arise, that a cash loan above Rs. 20,000 in breach of section 269SS of the Income Tax Act only attracts a penalty and is not for that reason an unenforceable debt, and that a revisional court should not upset concurrent findings without perversity. It modified the Damodar S. Prabhu compounding costs (nil if the cheque amount is paid before defence evidence; 5% if paid after defence evidence but before judgment; 7.5% before the Sessions Court or a High Court; 10% before the Supreme Court). It also directed, for all section 138 cases, dasti and electronic service of summons, a standard synopsis at the top of every complaint, online payment links in summons, early use of section 143A, and that no summons need issue to the accused at the pre-cognizance stage under section 223 BNSS, with High Courts and District Courts to implement the guidelines by 1 November 2025.",
    hiSummary:
      "चेक का निष्पादन स्वीकार होने पर धाराओं 118 और 139 की उपधारणाएं लागू होती हैं, और आयकर अधिनियम की धारा 269SS के उल्लंघन वाला 20,000 रुपए से अधिक का नकद ऋण केवल शास्ति आकर्षित करता है, ऋण अप्रवर्तनीय नहीं होता। न्यायालय ने शमन खर्च बदले (बचाव साक्ष्य से पहले भुगतान पर 0%, निर्णय से पहले 5%, सेशन न्यायालय या उच्च न्यायालय में 7.5%, उच्चतम न्यायालय में 10%) और समन की दस्ती व इलेक्ट्रॉनिक तामील, परिवाद के साथ सारांश तथा धारा 223 भा.ना.सु.सं. के अधीन संज्ञान-पूर्व समन की आवश्यकता न होने के निदेश दिए।",
    tags: ["compounding", "costs", "presumption", "procedure", "summons", "bnss"],
    source: "https://indiankanoon.org/doc/198100584/",
  },
];
