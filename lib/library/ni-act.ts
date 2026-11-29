/**
 * Statute text for Munshi's legal library.
 *
 * Negotiable Instruments Act, 1881 (26 of 1881), Chapter XVII, sections 138 to 148, as consolidated on
 * India Code, which carries amendments up to the Negotiable Instruments (Amendment) Act, 2018
 * (20 of 2018). Text fetched November 2026.
 *
 * English: India Code consolidated text (indiacode.gov.in), checked word for word against the official
 * PDF, with two typing slips in s. 138 corrected from the 1988 Gazette text (see the notes on s. 138).
 * Hindi: India Code official Hindi text of the Act (परक्राम्य लिखत अधिनियम, 1881), transcribed from
 * the PDF, including its own wording and spelling.
 *
 * Square brackets mark words inserted or substituted by amendment, exactly as printed. Footnote numbers
 * are dropped; what the footnotes say is given in `notes`.
 *
 * BNSS: Bharatiya Nagarik Suraksha Sanhita, 2023 (46 of 2023), section 223. English from India Code;
 * Hindi from the Gazette of India (Extraordinary), Part II, Section 1, page 255, as hosted on India Code.
 */

export type StatuteAct = "NI" | "BNSS";

export interface StatuteSection {
  act: StatuteAct;
  number: string;
  title: string;
  titleHi: string;
  /** Official English text, verbatim. */
  text: string;
  /** Official Hindi text, verbatim. */
  hi: string;
  /** Amendment history and reading notes. Not part of the statutory text. */
  notes: string[];
  tags: string[];
  source: string;
  sourceHi: string;
}

export const NI_ACT_INFO = {
  name: "Negotiable Instruments Act, 1881",
  nameHi: "परक्राम्य लिखत अधिनियम, 1881",
  actNumber: "26 of 1881",
  chapter: "Chapter XVII: Of penalties in case of dishonour of certain cheques for insufficiency of funds in the accounts",
  chapterHi: "अध्याय 17: खातों में अपर्याप्त निधियों के कारण कतिपय चेकों के अनादरण की दशा में शास्तियां",
  sourceEn: "https://indiacode.gov.in/server/api/core/bitstreams/82bf1927-5e52-4aab-a876-50552c5952cd/content",
  sourceHi: "https://indiacode.gov.in/server/api/core/bitstreams/54478714-cfdd-4e30-bdd5-6c5d473868ac/content",
  sourceGazette1988: "https://indiacode.gov.in/server/api/core/bitstreams/b90ffbbd-3095-4eb1-aec2-def27ca4ef41/content",
} as const;

export const BNSS_INFO = {
  name: "Bharatiya Nagarik Suraksha Sanhita, 2023",
  nameHi: "भारतीय नागरिक सुरक्षा संहिता, 2023",
  actNumber: "46 of 2023",
  inForce: "2024-07-01",
  sourceEn: "https://indiacode.gov.in/server/api/core/bitstreams/73f93470-5f6a-4f0f-bc23-1309e32b9554/content",
  sourceHi: "https://indiacode.gov.in/server/api/core/bitstreams/db9d80cb-c213-4f84-8282-b798fdf530e6/content",
} as const;

export const NI_SECTIONS: StatuteSection[] = [
  {
    act: "NI",
    number: "138",
    title: "Dishonour of cheque for insufficiency, etc., of funds in the account",
    titleHi: "खातों में अपर्याप्त निधियों, आदि के कारण चेक का अनादरण",
    text: [
      "138. Dishonour of cheque for insufficiency, etc., of funds in the account.—Where any cheque drawn by a person on an account maintained by him with a banker for payment of any amount of money to another person from out of that account for the discharge, in whole or in part, of any debt or other liability, is returned by the bank unpaid, either because of the amount of money standing to the credit of that account is insufficient to honour the cheque or that it exceeds the amount arranged to be paid from that account by an agreement made with that bank, such person shall be deemed to have committed an offence and shall, without prejudice to any other provision of this Act, be punished with imprisonment for [a term which may be extended to two years], or with fine which may extend to twice the amount of the cheque, or with both:",
      "Provided that nothing contained in this section shall apply unless—",
      "(a) the cheque has been presented to the bank within a period of six months from the date on which it is drawn or within the period of its validity, whichever is earlier;",
      "(b) the payee or the holder in due course of the cheque, as the case may be, makes a demand for the payment of the said amount of money by giving a notice, in writing, to the drawer of the cheque, [within thirty days] of the receipt of information by him from the bank regarding the return of the cheque as unpaid; and",
      "(c) the drawer of such cheque fails to make the payment of the said amount of money to the payee or, as the case may be, to the holder in due course of the cheque, within fifteen days of the receipt of the said notice.",
      "Explanation.—For the purposes of this section, “debt or other liability” means a legally enforceable debt or other liability.",
    ].join("\n"),
    hi: [
      "138. खातों में अपर्याप्त निधियों, आदि के कारण चेक का अनादरण—जहां किसी व्यक्ति द्वारा किसी ऋण या अन्य दायित्व के पूर्णत: या भागत: उन्मोचन के लिए किसी बैंककार के पास अपने द्वारा रखे गए खाते में से किसी अन्य व्यक्ति को किसी धनराशि के संदाय के लिए लिखा गया कोई चेक बैंक द्वारा संदाय किए बिना या तो इस कारण लौटा दिया जाता है कि उस खाते में जमा धनराशि उस चेक का आदरण करने के लिए अपर्याप्त है या वह उस रकम से अधिक है जिसका बैंक के साथ किए गए कराकर द्वारा उस खाते में से संदाय करने करने का ठहराव किया गया है, वहां ऐसे व्यक्ति के बारे में यह समझा जाएगा कि उसने अपराध किया है और वह, इस अधिनियम के किसी अन्य उपबंध पर प्रतिकूल प्रभाव डाले बिना, कारावास से, जिसकी अवधि [दो वर्ष] तक की हो सकेगी या जुर्माने से, जो चेक की रकम का दुगुना तक हो सकेगा, या दोनों से, दंडनीय होगा :",
      "परन्तु इस धारा में अंतर्विष्ट कोई बात तब तक लागू नहीं होगी जब तक—",
      "(क) वह चेक उसके, लिखे जाने की तारीख से छह मास की अवधि के भीतर या उसकी विधिमान्यता की अवधि के भीतर जो भी पूर्वतर हो, बैंक को प्रस्तुत न किया गया हो;",
      "(ख) चेक का पाने वाला या धारक, सम्यक् अनुक्रम में चेक के लेखीवाल को, असंदत्त चेक के लौटाए जाने की बाबत बैंक से उसे सूचना की प्राप्ति के [तीस दिन] के भीतर, लिखित रूप में सूचना देकर उक्त धनराशि के संदाय के लिए मांग नहीं करता है; और",
      "(ग) ऐसे चेक का लेखीवाल, चेक के पाने वाले को या धारक को उक्त सूचना की प्राप्ति के पंद्रह दिन के भीतर उक्त धनराशि का संदाय सम्यक् अनुक्रम में करने में असफल नहीं रहता है ।",
      "स्पष्टीकरण—इस धारा के प्रयोजनों के लिए, “ऋण या अन्य दायित्व” से विधित: प्रवर्तनीय ऋण या अन्य दायित्व अभिप्रेत है ।",
    ].join("\n"),
    notes: [
      "Chapter XVII inserted by Act 66 of 1988, s. 4 (w.e.f. 1-4-1989).",
      "\"a term which may be extended to two years\" substituted for \"a term which may be extended to one year\" by Act 55 of 2002, s. 7 (w.e.f. 6-2-2003).",
      "\"within thirty days\" substituted for \"within fifteen days\" by Act 55 of 2002, s. 7 (w.e.f. 6-2-2003).",
      "Text note: clause (b) reads \"a notice, in writing,\" and the Explanation reads \"debt or other liability\", as enacted by Act 66 of 1988 (Gazette copy on India Code). The India Code consolidated English text has two typing slips at these points (\"a notice; in writing\" and \"debt of other liability\") that are not reproduced here.",
    ],
    tags: ["offence", "notice", "limitation", "penalty", "legally-enforceable-debt"],
    source: "https://indiacode.gov.in/handle/123456789/535883",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "139",
    title: "Presumption in favour of holder",
    titleHi: "धारक के पक्ष में उपधारणा",
    text: [
      "139. Presumption in favour of holder.—It shall be presumed, unless the contrary is proved, that the holder of a cheque received the cheque of the nature referred to in section 138 for the discharge, in whole or in part, of any debt or other liability.",
    ].join("\n"),
    hi: [
      "139. धारक के पक्ष में उपधारणा—जब तक कि तत्प्रतिकूल साबित न हो, यह उपधारणा की जाएगी कि चेक के धारक ने धारा 138 में निर्दिष्ट प्रकृति का चेक किसी ऋण या अन्य दायित्व के पूर्णत: या भागत: उन्मोचन के लिए प्राप्त किया है ।",
    ].join("\n"),
    notes: [],
    tags: ["presumption", "evidence", "legally-enforceable-debt"],
    source: "https://indiacode.gov.in/handle/123456789/535884",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "140",
    title: "Defence which may not be allowed in any prosecution under section 138",
    titleHi: "प्रतिरक्षा, जो धारा 138 के अधीन किसी अभियोजन में अनुज्ञात नहीं की जा सकेगी",
    text: [
      "140. Defence which may not be allowed in any prosecution under section 138.—It shall not be a defence in a prosecution for an offence under section 138 that the drawer had no reason to believe when he issued the cheque that the cheque may be dishonoured on presentment for the reasons stated in that section.",
    ].join("\n"),
    hi: [
      "140. प्रतिरक्षा, जो धारा 138 के अधीन किसी अभियोजन में अनुज्ञात नहीं की जा सकेगी—धारा 138 के अधीन किसी अपराध के लिए अभियोजन में यह कोई प्रतिरक्षा नहीं होगी कि जब लेखीवाल ने चेक जारी किया था तब उसके पास यह विश्वास करने का कोई कारण नहीं था कि चेक का, प्रस्तुत किए जाने पर, उस धारा में कथित कारणों से अनादरण हो सकता है ।",
    ].join("\n"),
    notes: [],
    tags: ["defence"],
    source: "https://indiacode.gov.in/handle/123456789/535886",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "141",
    title: "Offences by companies",
    titleHi: "कंपनियों द्वारा अपराध",
    text: [
      "141. Offences by companies.—(1) If the person committing an offence under section 138 is a company, every person who, at the time the offence was committed, was in charge of, and was responsible to, the company for the conduct of the business of the company, as well as the company, shall be deemed to be guilty of the offence and shall be liable to be proceeded against and punished accordingly:",
      "Provided that nothing contained in this sub-section shall render any person liable to punishment if he proves that the offence was committed without his knowledge, or that he had exercised all due diligence to prevent the commission of such offence:",
      "[Provided further that where a person is nominated as a Director of a company by virtue of his holding any office or employment in the Central Government or State Government or a financial corporation owned or controlled by the Central Government or the State Government, as the case may be, he shall not be liable for prosecution under this Chapter.]",
      "(2) Notwithstanding anything contained in sub-section (1), where any offence under this Act has been committed by a company and it is proved that the offence has been committed with the consent or connivance of, or is attributable to, any neglect on the part of, any director, manager, secretary or other officer of the company, such director, manager, secretary or other officer shall also be deemed to be guilty of that offence and shall be liable to be proceeded against and punished accordingly.",
      "Explanation.—For the purposes of this section,—",
      "(a) “company” means any body corporate and includes a firm or other association of individuals; and",
      "(b) “director”, in relation to a firm, means a partner in the firm.",
    ].join("\n"),
    hi: [
      "141. कंपनियों द्वारा अपराध—(1) यदि धारा 138 के अधीन अपराध करने वाला व्यक्ति कोई कंपनी है तो ऐसा प्रत्येक व्यक्ति जो उस अपराध के किए जाने के समय उस कंपनी के कारबार के संचालन के लिए उस कंपनी का भारसाधक और उसके प्रति उत्तरदायी था और साथ ही वह कंपनी भी ऐसे अपराध के लिए दोषी समझे जाएंगे और तदनुसार अपने विरुद्ध कार्यवाही किए जाने और दंडित किए जाने के भागी होंगे :",
      "परंतु इस उपधारा की कोई बात किसी ऐसे व्यक्ति को दंड का भागी नहीं बनाएगी यदि वह यह साबित कर देता है कि अपराध उसकी जानकारी के बिना किया गया था अथवा उसने ऐसे अपराध के निवारण के लिए सब सम्यक् तत्परता बरती थी :",
      "[परंतु यह और कि जहां किसी व्यक्ति को, यथास्थिति, केंद्रीय सरकार या राज्य सरकार या केंद्रीय सरकार अथवा राज्य सरकार के स्वामित्वाधीन या नियंत्रणाधीन किसी वित्त निगम में कोई पद धारण करने या नियोजन में रहने के कारण किसी कंपनी के निदेशक के रूप में नामनिर्दिष्ट किया जाता है, वहां वह इस अध्याय के अधीन अभियोजन का भागी नहीं होगा ।]",
      "(2) उपधारा (1) में किसी बात के होते हुए भी, जहां इस अधिनियम के अधीन कोई अपराध किसी कंपनी द्वारा किया गया है और यह साबित हो जाता है कि वह अपराध कंपनी के किसी निदेशक, प्रबंधक, सचिव या अन्य अधिकारी की सहमति या मौनानुकूलता से किया गया है या उस अपराध का किया जाना उसकी किसी उपेक्षा के कारण माना जा सकता है वहां ऐसा निदेशक, प्रबंधक, सचिव या अन्य अधिकारी भी, उस अपराध का दोषी समझा जाएगा और तदनुसार अपने विरुद्ध कार्यवाही किए जाने और दंडित किए जाने का भागी होगा ।",
      "स्पष्टीकरण—इस धारा के प्रयोजनों के लिए,—",
      "(क) “कंपनी” से कोई निगमित निकाय अभिप्रेत है और इसके अंतर्गत फर्म या व्यक्तियों का अन्य संगम है; और",
      "(ख) किसी फर्म के संबंध में, “निदेशक” से उस फर्म का कोई भागीदार अभिप्रेत है ।",
    ].join("\n"),
    notes: [
      "Second proviso to sub-section (1) inserted by Act 55 of 2002, s. 8 (w.e.f. 6-2-2003).",
    ],
    tags: ["company-liability", "vicarious-liability"],
    source: "https://indiacode.gov.in/handle/123456789/535887",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "142",
    title: "Cognizance of offences",
    titleHi: "अपराधों का संज्ञान",
    text: [
      "142. Cognizance of offences.—[(1)] Notwithstanding anything contained in the Code of Criminal Procedure, 1973 (2 of 1974),—",
      "(a) no court shall take cognizance of any offence punishable under section 138 except upon a complaint, in writing, made by the payee or, as the case may be, the holder in due course of the cheque;",
      "(b) such complaint is made within one month of the date on which the cause of action arises under clause (c) of the proviso to section 138:",
      "[Provided that the cognizance of a complaint may be taken by the Court after the prescribed period, if the complainant satisfies the Court that he had sufficient cause for not making a complaint within such period;]",
      "(c) no court inferior to that of a Metropolitan Magistrate or a Judicial Magistrate of the first class shall try any offence punishable under section 138.].",
      "[(2) The offence under section 138 shall be inquired into and tried only by a court within whose local jurisdiction,—",
      "(a) if the cheque is delivered for collection through an account, the branch of the bank where the payee or holder in due course, as the case may be, maintains the account, is situated; or",
      "(b) if the cheque is presented for payment by the payee or holder in due course, otherwise through an account, the branch of the drawee bank where the drawer maintains the account, is situated.",
      "Explanation.—For the purposes of clause (a), where a cheque is delivered for collection at any branch of the bank of the payee or holder in due course, then, the cheque shall be deemed to have been delivered to the branch of the bank in which the payee or holder in due course, as the case may be, maintains the account.]",
    ].join("\n"),
    hi: [
      "142. अपराधों का संज्ञान—[(1)] दंड प्रक्रिया संहिता, 1973 (1974 का 2) में किसी बात के होते हुए भी,—",
      "(क) कोई भी न्यायालय धारा 138 के अधीन दंडनीय किसी अपराध का संज्ञान, चेक के पाने वाले या धारक द्वारा सम्यक् अनुक्रम में किए गए लिखित परिवाद पर ही करेगा, अन्यथा नहीं;",
      "(ख) ऐसा परिवाद उस तारीख के एक मास के भीतर किया जाता है जिसको धारा 138 के परंतुक के खंड (ग) के अधीन वाद हेतुक उद्भूत होता है :",
      "[परंतु न्यायालय द्वारा किसी परिवाद का संज्ञान विहित अवधि के पश्चात् लिया जा सकेगा यदि परिवादी न्यायालय का यह समाधान कर देता है कि उसके पास ऐसी अवधि के भीतर परिवाद नहीं करने का पर्याप्त कारण था ;]",
      "(ग) महानगर मजिस्ट्रेट या प्रथम वर्ग न्यायिक मजिस्ट्रेट के न्यायालय से अवर कोई न्यायालय धारा 138 के अधीन दंडनीय किसी अपराध का विचारण नहीं करेगा ।",
      "[(2) धारा 138 के अधीन दंडनीय अपराध की जांच और उसका विचारण, केवल ऐसे न्यायालय द्वारा किया जाएगा, जिसकी स्थानीय अधिकारिता के भीतर,—",
      "(क) यदि चेक किसी खाते के माध्यम से संग्रहण के लिए परिदत्त किया जाता है तो, बैंक की शाखा जहां पर, यथास्थिति, सम्यक् अनुक्रम में, पाने वाला या धारक खाता बनाए रखता है, स्थित है; या",
      "(ख) यदि चेक, सम्यक् अनुक्रम में, पाने वाले या धारक द्वारा, संदाय के लिए खाते के माध्यम से अन्यथा प्रस्तुत किया जाता है, ऊपरवाल की बैंक की शाखा, जहां पर लेखीवाल खाता बनाए रखता है, स्थित है ।",
      "स्पष्टीकरण—खंड (क) के प्रयोजनों के लिए, जहां कोई चेक सम्यक् अनुक्रम में पाने वाले या धारक के बैंक की किसी शाखा में संग्रहण के लिए परिदत्त किया जाता है वहां चेक बैंक की उस शाखा में परिदत्त किया गया समझा जाएगा जिसमें, यथास्थिति, पाने वाला या धारक, सम्यक् अनुक्रम में, खाता बनाए रखता है ।",
    ].join("\n"),
    notes: [
      "Section 142 numbered as sub-section (1) by Act 26 of 2015, s. 3 (w.e.f. 15-6-2015).",
      "Proviso to clause (b) (condonation of delay) inserted by Act 55 of 2002, s. 9 (w.e.f. 6-2-2003).",
      "Sub-section (2) inserted by Act 26 of 2015, s. 3 (w.e.f. 15-6-2015). It replaced the rule in Dashrath Rupsingh Rathod v. State of Maharashtra, (2014) 9 SCC 129, which had confined jurisdiction to the court where the drawee bank is located.",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["cognizance", "limitation", "jurisdiction", "complaint"],
    source: "https://indiacode.gov.in/handle/123456789/535888",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "142A",
    title: "Validation for transfer of pending cases",
    titleHi: "लंबित मामलों के अंतरण का विधिमान्यकरण",
    text: [
      "[142A. Validation for transfer of pending cases.—(1) Notwithstanding anything contained in the Code of Criminal Procedure, 1973 (2 of 1974) or any judgment, decree, order or direction of any court, all cases transferred to the court having jurisdiction under sub-section (2) of section 142, as amended by the Negotiable Instruments (Amendment) Ordinance, 2015 (Ord. 6 of 2015), shall be deemed to have been transferred under this Act, as if that sub-section had been in force at all material times.",
      "(2) Notwithstanding anything contained in sub-section (2) of section 142 or sub-section (1), where the payee or the holder in due course, as the case may be, has filed a complaint against the drawer of a cheque in the court having jurisdiction under sub-section (2) of section 142 or the case has been transferred to that court under sub-section (1) and such complaint is pending in that court, all subsequent complaints arising out of section 138 against the same drawer shall be filed before the same court irrespective of whether those cheques were delivered for collection or presented for payment within the territorial jurisdiction of that court.",
      "(3) If, on the date of the commencement of the Negotiable Instruments (Amendment) Act, 2015 (26 of 2015), more than one prosecution filed by the same payee or holder in due course, as the case may be, against the same drawer of cheques is pending before different courts, upon the said fact having been brought to the notice of the court, such court shall transfer the case to the court having jurisdiction under sub-section (2) of section 142, as amended by the Negotiable Instruments (Amendment) Ordinance, 2015 (Ord. 6 of 2015), before which the first case was filed and is pending, as if that sub-section had been in force at all material times.]",
    ].join("\n"),
    hi: [
      "[142क. लंबित मामलों के अंतरण का विधिमान्यकरण—(1) दंड प्रक्रिया संहिता, 1973 (1974 का 2) या किसी न्यायालय के किसी निर्णय, डिक्री, आदेश या निदेश में अंतर्विष्ट किसी बात के होते हुए भी, परक्राम्य लिखत (संशोधन) अध्यादेश, 2015 द्वारा यथा संशोधित धारा 142 की उपधारा (2) के अधीन अधिकारिता रखने वाले न्यायालय को अन्तरित सभी मामले इस अधिनियम के अधीन इस प्रकार अंतरित किए जाएंगे मानो वह उपधारा सभी तात्त्विक समयों पर प्रवृत्त थी ।",
      "(2) धारा 142 की उपधारा (2) या उपधारा (1) में अंतर्विष्ट किसी बात के होते हुए भी, जहां सम्यक् अनुक्रम में, यथास्थिति, पाने वाले ने या धारक ने, धारा 142 की उपधारा (2) के अधीन अधिकारिता रखने वाले न्यायालय में किसी चेक के लेखीवाल के विरुद्ध कोई परिवाद फाइल किया है या उपधारा (1) के अधीन मामला उस न्यायालय को अंतरित किया गया है और ऐसा परिवाद उस न्यायालय में लंबित है, वहां उसी लेखीवाल के विरुद्ध धारा 138 से उद्भूत होने वाले सभी पश्चात्वर्ती परिवाद, इस बात पर विचार किए बिना कि क्या वे चेक उस न्यायालय की क्षेत्रीय अधिकारिता के भीतर संग्रहण के लिए परिदत्त या संदाय के लिए प्रस्तुत किए गए थे, उसी न्यायालय के समक्ष फाइल किए जाएंगे ।",
      "(3) यदि परक्राम्य लिखत (संशोधन) अधिनियम, 2015 के प्रारंभ की तारीख को, यथास्थिति, उसी पाने वाले या धारक द्वारा सम्यक् अनुक्रम में चेकों के उसी लेखीवाल के विरुद्ध फाइल किए गए एक से अधिक अभियोजन भिन्न-भिन्न न्यायालयों के समक्ष लंबित हैं, तो न्यायालय की अवेक्षा में उक्त तथ्य लाए जाने पर, वह न्यायालय परक्राम्य लिखत (संशोधन) अध्यादेश, 2015 द्वारा यथा संशोधित धारा 142 की उपधारा (2) के अधीन अधिकारिता रखने वाले ऐसे न्यायालय को, जिसके समक्ष पहला मामला फाइल किया गया था और लंबित है, वह मामला इस प्रकार अंतरित कर देगा, मानो वह उपधारा सभी तात्त्विक समयों पर प्रवृत्त थी ।]",
    ].join("\n"),
    notes: [
      "Inserted by Act 26 of 2015, s. 4 (w.e.f. 15-6-2015).",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["jurisdiction", "transfer"],
    source: "https://indiacode.gov.in/handle/123456789/535889",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "143",
    title: "Power of Court to try cases summarily",
    titleHi: "न्यायालय की मामलों का संक्षिप्त विचारण करने की शक्ति",
    text: [
      "[143. Power of Court to try cases summarily.—(1) Notwithstanding anything contained in the Code of Criminal Procedure, 1973 (2 of 1974) all offences under this Chapter shall be tried by a Judicial Magistrate of the first class or by a Metropolitan Magistrate and the provisions of sections 262 to 265 (both inclusive) of the said Code shall, as far as may be, apply to such trials:",
      "Provided that in the case of any conviction in a summary trial under this section, it shall be lawful for the Magistrate to pass a sentence of imprisonment for a term not exceeding one year and an amount of fine exceeding five thousand rupees:",
      "Provided further that when at the commencement of, or in the course of, a summary trial under this section, it appears to the Magistrate that the nature of the case is such that a sentence of imprisonment for a term exceeding one year may have to be passed or that it is, for any other reason, undesirable to try the case summarily, the Magistrate shall after hearing the parties, record an order to that effect and thereafter recall any witness who may have been examined and proceed to hear or rehear the case in the manner provided by the said Code.",
      "(2) The trial of a case under this section shall, so far as practicable, consistently with the interests of justice, be continued from day to day until its conclusion, unless the Court finds the adjournment of the trial beyond the following day to be necessary for reasons to be recorded in writing.",
      "(3) Every trial under this section shall be conducted as expeditiously as possible and an endeavour shall be made to conclude the trial within six months from the date of filing of the complaint.",
    ].join("\n"),
    hi: [
      "[143. न्यायालय की मामलों का संक्षिप्त विचारण करने की शक्ति—(1) दंड प्रक्रिया संहिता, 1973 (1974 का 2) में किसी बात के होते हुए भी, इस अध्याय के अधीन सभी अपराधों का विचारण प्रथम श्रेणी के न्यायिक मजिस्ट्रेट या महानगर मजिस्ट्रेट द्वारा किया जाएगा और उक्त संहिता की धारा 262 से धारा 265 के उपबंध (दोनों धाराओं को सम्मिलित करते हुए), जहां तक हो सके, ऐसे विचारणों को लागू होंगे :",
      "परंतु इस धारा के अधीन संक्षिप्त विचारण में किसी दोषसिद्धि की दशा में, मजिस्ट्रेट के लिए ऐसे कारावास का, जिसकी अवधि एक वर्ष से अधिक नहीं होगी और ऐसे जुर्माने का जिसकी रकम पांच हजार रुपए से अधिक नहीं होगी, दंडादेश पारित करना विधिपूर्ण होगा :",
      "परंतु यह और कि इस धारा के अधीन संक्षिप्त विचारण के प्रारंभ पर या उसके दौरान जब मजिस्ट्रेट को यह प्रतीत होता है कि मामले की प्रकृति ऐसी है कि एक वर्ष से अधिक अवधि के कारावास का दंडादेश पारित किया जा सकता है या यह कि किसी अन्य कारण से, मामले का संक्षिप्त रूप में विचारण किया जाना अवांछनीय है तो मजिस्ट्रेट पक्षकारों को सुनने के पश्चात्, उस आशय का आदेश अभिलिखित करेगा और तत्पश्चात् ऐसे किसी साक्षी को वापस बुलाएगा जिसकी परीक्षा की जा चुकी है और उक्त संहिता में उपबंधित रीति से मामले को सुनने या पुन: सुनने के लिए अग्रसर होगा ।",
      "(2) इस धारा के अधीन किसी मामले का विचारण, यथासाध्य, अविरोध न्याय के हित में उसके समापन तक दिन प्रतिदिन जारी रखा जाएगा । जब तक कि न्यायालय लेखबद्ध किए जाने वाले कारणों से विचारण का अगले दिन से परे के लिए स्थगित किया जाना आवश्यक नहीं समझता है ।",
      "(3) इस धारा के अधीन प्रत्येक विचारण यथासंभव शीघ्रता से संचालित किया जाएगा और विचारण को परिवाद फाइल करने की तारीख से छह मास के भीतर समाप्त करने का प्रयास किया जाएगा ।",
    ].join("\n"),
    notes: [
      "Sections 143 to 147 inserted by Act 55 of 2002, s. 10 (w.e.f. 6-2-2003).",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["summary-trial", "procedure"],
    source: "https://indiacode.gov.in/handle/123456789/535890",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "143A",
    title: "Power to direct interim compensation",
    titleHi: "अंतरिम प्रतिकर का निदेश देने की शक्ति",
    text: [
      "[143A. Power to direct interim compensation.—(1) Notwithstanding anything contained in the Code of Criminal Procedure, 1973, the Court trying an offence under section 138 may order the drawer of the cheque to pay interim compensation to the complainant—",
      "(a) in a summary trial or a summons case, where he pleads not guilty to the accusation made in the complaint; and",
      "(b) in any other case, upon framing of charge.",
      "(2) The interim compensation under sub-section (1) shall not exceed twenty per cent. of the amount of the cheque.",
      "(3) The interim compensation shall be paid within sixty days from the date of the order under sub-section (1), or within such further period not exceeding thirty days as may be directed by the Court on sufficient cause being shown by the drawer of the cheque.",
      "(4) If the drawer of the cheque is acquitted, the Court shall direct the complainant to repay to the drawer the amount of interim compensation, with interest at the bank rate as published by the Reserve Bank of India, prevalent at the beginning of the relevant financial year, within sixty days from the date of the order, or within such further period not exceeding thirty days as may be directed by the Court on sufficient cause being shown by the complainant.",
      "(5) The interim compensation payable under this section may be recovered as if it were a fine under section 421 of the Code of Criminal Procedure, 1973 (2 of 1974).",
      "(6) The amount of fine imposed under section 138 or the amount of compensation awarded under section 357 of the Code of Criminal Procedure, 1973 (2 of 1974), shall be reduced by the amount paid or recovered as interim compensation under this section.]",
    ].join("\n"),
    hi: [
      "[143क. अंतरिम प्रतिकर का निदेश देने की शक्ति—(1) दंड प्रक्रिया संहिता, 1973 (1974 का 2) में अंतर्विष्ट किसी बात के होते हुए भी, धारा 138 के अधीन किसी अपराध का विचारण करने वाला न्यायालय चेक के लेखीवाल को—",
      "(क) संक्षिप्त विचारण या समन मामले में, जहां उसने परिवाद में किए गए अभियोग का दोषी नहीं होने का अभिवाक् किया हो ; और",
      "(ख) अन्य किसी मामले में, आरोप विरचित किए जाने पर,",
      "परिवादी को अंतरिम प्रतिकर का संदाय करने का आदेश दे सकेगा ।",
      "(2) उपधारा (1) के अधीन अंतरिम प्रतिकर चेक की रकम के बीस प्रतिशत से अधिक नहीं होगा ।",
      "(3) अंतरिम प्रतिकर का संदाय, उपधारा (1) के अधीन जारी आदेश की तारीख से साठ दिन के भीतर या चेक के लेखीवाल द्वारा पर्याप्त कारण दर्शित किए जाने पर तीस दिन से अनधिक की ऐसी और अवधि के भीतर, जिसका न्यायालय द्वारा निदेश दिया जाए, किया जाएगा ।",
      "(4) यदि चेक के लेखीवाल को दोषमुक्त कर दिया जाता है, तो न्यायालय परिवादी को प्रतिकर की अंतरिम रकम लेखीवाल को, आदेश की तारीख से साठ दिन के भीतर या परिवादी द्वारा पर्याप्त कारण दर्शित किए जाने पर तीस दिन से अनधिक की ऐसी और अवधि के भीतर, जिसका न्यायालय द्वारा निदेश दिया जाए, सुसंगत वित्तीय वर्ष के प्रारंभ पर प्रचलित भारतीय रिजर्व बैंक द्वारा यथा प्रकाशित बैंक दर से ब्याज सहित प्रतिसंदाय करने का निदेश देगा ।",
      "(5) इस धारा के अधीन संदेय अंतरिम प्रतिकर इस प्रकार वसूल किया जा सकेगा, मानो यह दंड प्रक्रिया संहिता, 1973 (1974 का 2) की धारा 421 के अधीन कोई जुर्माना था ।",
      "(6) धारा 138 के अधीन अधिरोपित जुर्माने की रकम या दंड प्रक्रिया संहिता, 1973 (1974 का 2) की धारा 357 के अधीन अधिनिर्णीत प्रतिकर की रकम में से इस धारा के अधीन अंतरिम प्रतिकर के रूप में संदत्त या वसूल की गई रकम घटा दी जाएगी ।]",
    ].join("\n"),
    notes: [
      "Inserted by Act 20 of 2018, s. 2 (w.e.f. 1-9-2018).",
      "Prospective only: applies where the section 138 offence was committed after 1-9-2018 (G.J. Raja v. Tejraj Surana, AIR 2019 SC 3817).",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["interim-compensation"],
    source: "https://indiacode.gov.in/handle/123456789/538062",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "144",
    title: "Mode of service of summons",
    titleHi: "समनों की तामील करने की रीति",
    text: [
      "144. Mode of service of summons.—(1) Notwithstanding anything contained in the Code of Criminal Procedure, 1973 (2 of 1974) and for the purposes of this Chapter, a Magistrate issuing a summons to an accused or a witness may direct a copy of summons to be served at the place where such accused or witness ordinarily resides or carries on business or personally works for gain, by speed post or by such courier services as are approved by a Court of Session.",
      "(2) Where an acknowledgment purporting to be signed by the accused or the witness or an endorsement purported to be made by any person authorised by the postal department or the courier services that the accused or the witness refused to take delivery of summons has been received, the Court issuing the summons may declare that the summons has been duly served.",
    ].join("\n"),
    hi: [
      "144. समनों की तामील करने की रीति—(1) दंड प्रक्रिया संहिता, 1973 (1974 का 2) में किसी बात के होते हुए भी, और इस अध्याय के प्रयोजनों के लिए, किसी अभियुक्त या साक्षी को समन जारी करते हुए कोई मजिस्ट्रेट समन की एक प्रति उस स्थान पर स्पीड पोस्ट या ऐसी कूरियर सेवाओं के द्वारा जो सेशन न्यायालय द्वारा अनुमोदित है, तामील करने का निदेश दे सकेगा जहां ऐसा अभियुक्त या साक्षी मामूली तौर से निवास करता है या कारबार करता है या लाभ के लिए व्यक्तिगत रूप से कार्य करता है ।",
      "(2) जहां ऐसी कोई अभिस्वीकृति, जिसका किसी अभियुक्त या साक्षी द्वारा हस्ताक्षरित की जानी तात्पर्यित है या उसका पृष्ठांकन डाक विभाग या कूरियर सेवाओं द्वारा प्राधिकृत किसी व्यक्ति द्वारा किया गया इस प्रकार तात्पर्यित है कि अभियुक्त या साक्षी ने समन लेने से इन्कार कर दिया है, प्राप्त हुई है, वहां समन जारी करने वाला न्यायालय यह घोषित कर सकेगा कि समन की सम्यक् रूप से तामील हो गई है ।",
    ].join("\n"),
    notes: [
      "Sections 143 to 147 inserted by Act 55 of 2002, s. 10 (w.e.f. 6-2-2003).",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["summons", "service", "procedure"],
    source: "https://indiacode.gov.in/handle/123456789/535891",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "145",
    title: "Evidence on affidavit",
    titleHi: "शपथपत्र पर साक्ष्य",
    text: [
      "145. Evidence on affidavit.—(1) Notwithstanding anything contained in the Code of Criminal Procedure, 1973 (2 of 1974), the evidence of the complainant may be given by him on affidavit and may, subject to all just exceptions be read in evidence in any enquiry, trial or other proceeding under the said Code.",
      "(2) The Court may, if it thinks fit, and shall, on the application of the prosecution or the accused, summon and examine any person giving evidence on affidavit as to the facts contained therein.",
    ].join("\n"),
    hi: [
      "145. शपथपत्र पर साक्ष्य—(1) दंड प्रक्रिया संहिता, 1973 (1974 का 2) में किसी बात के होते हुए भी, परिवादी का साक्ष्य उसके द्वारा शपथपत्र पर दिया जा सकेगा और सभी न्यायसंगत अपवादों के अध्यधीन उक्त संहिता के अधीन किसी जांच, विचारण या अन्य कार्यवाही में साक्ष्य में पढ़ा जा सकेगा ।",
      "(2) न्यायालय, यदि वह उचित समझे, अभियोजन या अभियुक्त के आवेदन पर ऐसे किसी व्यक्ति को जो शपथपत्र पर साक्ष्य देता है, समन करेगा और उसमें अंतर्विष्ट तथ्यों के बारे में उसकी परीक्षा करेगा ।",
    ].join("\n"),
    notes: [
      "Sections 143 to 147 inserted by Act 55 of 2002, s. 10 (w.e.f. 6-2-2003).",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["evidence", "affidavit", "procedure"],
    source: "https://indiacode.gov.in/handle/123456789/535892",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "146",
    title: "Bank's slip prima facie evidence of certain facts",
    titleHi: "बैंक की पर्ची का कतिपय तथ्यों के लिए प्रथमदृष्ट्या साक्ष्य होना",
    text: [
      "146. Bank’s slip prima facie evidence of certain facts.—The Court shall, in respect of every proceeding under this Chapter, on production of Bank's slip or memo having thereon the official mark denoting that the cheque has been dishonoured, presume the fact of dishonour of such cheque, unless and until such fact is disproved.",
    ].join("\n"),
    hi: [
      "146. बैंक की पर्ची का कतिपय तथ्यों के लिए प्रथमदृष्ट्या साक्ष्य होना—न्यायालय इस अध्याय के अधीन प्रत्येक कार्यवाही के संबंध में बैंक की पर्ची या ज्ञापन के, जिसमें यह द्योतन करने वाला शासकीय चिह्न हो कि चेक अनादरित हो गया है, प्रस्तुत किए जाने पर ऐसे चेक का अनादर होने के तथ्य की अवधारणा करेगा जब तक कि ऐसे तथ्य को नासाबित न कर दिया गया हो ।",
    ].join("\n"),
    notes: [
      "Sections 143 to 147 inserted by Act 55 of 2002, s. 10 (w.e.f. 6-2-2003).",
    ],
    tags: ["evidence", "presumption", "bank-memo"],
    source: "https://indiacode.gov.in/handle/123456789/535893",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "147",
    title: "Offences to be compoundable",
    titleHi: "अपराध का शमनीय होना",
    text: [
      "147. Offences to be compoundable.—Notwithstanding anything contained in the Code of Criminal Procedure, 1973 (2 of 1974), every offence punishable under this Act shall be compoundable].",
    ].join("\n"),
    hi: [
      "147. अपराध का शमनीय होना—दंड प्रक्रिया संहिता, 1973 (1974 का 2) में किसी बात के होते हुए भी इस अधिनियम के अधीन दंडनीय प्रत्येक अपराध शमनीय होगा ।]",
    ].join("\n"),
    notes: [
      "Sections 143 to 147 inserted by Act 55 of 2002, s. 10 (w.e.f. 6-2-2003).",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["compounding"],
    source: "https://indiacode.gov.in/handle/123456789/535894",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
  {
    act: "NI",
    number: "148",
    title: "Power of Appellate Court to order payment pending appeal against conviction",
    titleHi: "दोषसिद्ध के विरुद्ध अपील के लंबित रहते संदाय का आदेश करने की अपील न्यायालय की शक्ति",
    text: [
      "[148. Power of Appellate Court to order payment pending appeal against conviction.—(1) Notwithstanding anything contained in the Code of Criminal Procedure, 1973 (2 of 1974), in an appeal by the drawer against conviction under section 138, the Appellate Court may order the appellant to deposit such sum which shall be a minimum of twenty per cent. of the fine or compensation awarded by the trial Court:",
      "Provided that the amount payable under this sub-section shall be in addition to any interim compensation paid by the appellant under section 143A.",
      "(2) The amount referred to in sub-section (1) shall be deposited within sixty days from the date of the order, or within such further period not exceeding thirty days as may be directed by the Court on sufficient cause being shown by the appellant.",
      "(3) The Appellate Court may direct the release of the amount deposited by the appellant to the complainant at any time during the pendency of the appeal:",
      "Provided that if the appellant is acquitted, the Court shall direct the complainant to repay to the appellant the amount so released, with interest at the bank rate as published by the Reserve Bank of India, prevalent at the beginning of the relevant financial year, within sixty days from the date of the order, or within such further period not exceeding thirty days as may be directed by the Court on sufficient cause being shown by the complainant.]",
    ].join("\n"),
    hi: [
      "[148. दोषसिद्ध के विरुद्ध अपील के लंबित रहते संदाय का आदेश करने की अपील न्यायालय की शक्ति—(1) दंड प्रक्रिया संहिता, 1973 (1974 का 2) में अंतर्विष्ट किसी बात के होते हुए भी, धारा 138 के अधीन दोषसिद्धि के विरुद्ध लेखीवाल द्वारा की गई किसी अपील में अपील न्यायालय, अपीलार्थी को ऐसी राशि जमा कराने का आदेश कर सकेगा, जो विचारण न्यायालय द्वारा अधिनिर्णीत जुर्माना या प्रतिकर का न्यूनतम बीस प्रतिशत होगी :",
      "परंतु इस धारा के अधीन संदेय रकम, धारा 143क के अधीन अपीलार्थी द्वारा संदत्त किसी भी अंतरिम प्रतिकर के अतिरिक्त होगी ।",
      "(2) उपधारा (1) में निर्दिष्ट रकम, आदेश की तारीख से साठ दिन के भीतर या अपीलार्थी द्वारा पर्याप्त कारण दर्शित किए जाने पर तीस दिन से अनधिक की ऐसी और अवधि के भीतर, जिसका न्यायालय द्वारा निदेश दिया जाए, जमा कराई जाएगी ।",
      "(3) अपील न्यायालय, अपील के लंबित रहने के दौरान किसी भी समय अपीलार्थी द्वारा जमा की गई रकम को परिवादी को देने का निदेश दे सकेगा :",
      "परंतु यदि अपीलार्थी दोषमुक्त कर दिया जाता है, तो न्यायालय, परिवादी को, आदेश की तारीख से साठ दिन के भीतर या परिवादी द्वारा पर्याप्त कारण दर्शित किए जाने पर तीस दिन से अनधिक की ऐसी और अवधि के भीतर, जिसका न्यायालय द्वारा निदेश दिया जाए, सुसंगत वित्तीय वर्ष के प्रारंभ पर प्रचलित भारतीय रिजर्व बैंक द्वारा यथा प्रकाशित बैंक दर पर ब्याज सहित इस प्रकार दी गई रकम का अपीलार्थी को प्रतिसंदाय करने का निदेश देगा ।]",
    ].join("\n"),
    notes: [
      "Inserted by Act 20 of 2018, s. 3 (w.e.f. 1-9-2018).",
      "Applies to appeals even where the complaint was filed before 1-9-2018 (Surinder Singh Deswal v. Virender Gandhi, (2019) 11 SCC 341).",
      "References to the Code of Criminal Procedure, 1973 are as enacted. The CrPC was repealed by the Bharatiya Nagarik Suraksha Sanhita, 2023 (s. 531), in force from 1 July 2024; appeals, applications, trials, inquiries and investigations pending on that date continue under the CrPC (BNSS s. 531(2)(a)).",
    ],
    tags: ["appeal", "deposit"],
    source: "https://indiacode.gov.in/handle/123456789/538063",
    sourceHi: NI_ACT_INFO.sourceHi,
  },
];

export const BNSS_SECTIONS: StatuteSection[] = [
  {
    act: "BNSS",
    number: "223",
    title: "Examination of complainant",
    titleHi: "परिवादी की परीक्षा",
    text: [
      "223. Examination of complainant.—(1) A Magistrate having jurisdiction while taking cognizance of an offence on complaint shall examine upon oath the complainant and the witnesses present, if any, and the substance of such examination shall be reduced to writing and shall be signed by the complainant and the witnesses, and also by the Magistrate:",
      "Provided that no cognizance of an offence shall be taken by the Magistrate without giving the accused an opportunity of being heard:",
      "Provided further that when the complaint is made in writing, the Magistrate need not examine the complainant and the witnesses—",
      "(a) if a public servant acting or purporting to act in the discharge of his official duties or a Court has made the complaint; or",
      "(b) if the Magistrate makes over the case for inquiry or trial to another Magistrate under section 212:",
      "Provided also that if the Magistrate makes over the case to another Magistrate under section 212 after examining the complainant and the witnesses, the latter Magistrate need not re-examine them.",
      "(2) A Magistrate shall not take cognizance on a complaint against a public servant for any offence alleged to have been committed in course of the discharge of his official functions or duties unless—",
      "(a) such public servant is given an opportunity to make assertions as to the situation that led to the incident so alleged; and",
      "(b) a report containing facts and circumstances of the incident from the officer superior to such public servant is received.",
    ].join("\n"),
    hi: [
      "223. (1) किसी परिवाद पर अपराध का संज्ञान लेते समय अधिकारिता रखने वाला मजिस्ट्रेट परिवादी की और यदि कोई साक्षी उपस्थित हैं तो उनकी शपथ पर परीक्षा करेगा और ऐसी परीक्षा का सारांश लेखबद्ध करेगा और परिवादी और साक्षियों द्वारा तथा मजिस्ट्रेट द्वारा भी हस्ताक्षरित किया जाएगा :",
      "परन्तु किसी अपराध का संज्ञान मजिस्ट्रेट द्वारा अभियुक्त को सुनवाई का अवसर दिए बिना नहीं किया जाएगा :",
      "परंतु यह और कि जब परिवाद लिख कर किया जाता है तब मजिस्ट्रेट के लिए परिवादी या साक्षियों की परीक्षा करना आवश्यक न होगा—",
      "(क) यदि परिवाद अपने पदीय कर्तव्यों के निर्वहन में कार्य करने वाले या कार्य करने का तात्पर्य रखने वाले लोक सेवक द्वारा या न्यायालय द्वारा किया गया है ; या",
      "(ख) यदि मजिस्ट्रेट जांच या विचारण के लिए मामले को धारा 212 के अधीन किसी अन्य मजिस्ट्रेट के हवाले कर देता है :",
      "परंतु यह भी कि यदि मजिस्ट्रेट परिवादी या साक्षियों की परीक्षा करने के पश्चात् मामले को धारा 212 के अधीन किसी अन्य मजिस्ट्रेट के हवाले करता है तो बाद वाले मजिस्ट्रेट के लिए उनकी फिर से परीक्षा करना आवश्यक न होगा :",
      "(2) कोई मजिस्ट्रेट ऐसे किसी अपराध के लिए लोक सेवक के विरूद्ध परिवाद पर संज्ञान ग्रहण नहीं करेगा जो उसके द्वारा अपने पदीय कृत्यों या कर्तव्यों के निर्वहन के दौरान किया जाना अभिकथित है, जब तक—",
      "(क) ऐसे लोक सेवक को उस परिस्थिति के बारे में प्राख्यान करने का अवसर नहीं दिया जाता है, जिसके कारण ऐसी अभिकथित घटना घटित हुई ; और",
      "(ख) ऐसे लोक सेवक के वरिष्ठ अधिकारी से घटना के तथ्यों और परिस्थितियों को अंतर्विष्ट करने वाली रिपोर्ट प्राप्त नहीं हो जाती है ।",
    ].join("\n"),
    notes: [
      "Replaces section 200 of the Code of Criminal Procedure, 1973 (examination of complainant). The CrPC was repealed by BNSS s. 531, and the BNSS came into force on 1 July 2024.",
      "New compared with CrPC s. 200: the first proviso to sub-section (1) (no cognizance without giving the accused an opportunity of being heard) and sub-section (2) (complaints against public servants).",
      "For complaints under section 138 of the NI Act, Sanjabij Tari v. Kishore S. Borcar (2025 INSC 1158) directed that there is no requirement to issue summons to the accused at the pre-cognizance stage under section 223. The law on this proviso is still developing, so check for later rulings.",
    ],
    tags: ["complaint", "cognizance", "procedure", "bnss", "examination-of-complainant"],
    source: "https://indiacode.gov.in/handle/123456789/546323",
    sourceHi: BNSS_INFO.sourceHi,
  },
];
