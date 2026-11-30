/**
 * First consultations recorded on the Notetaker in the week before the demo
 * day and not yet turned into case files. Each one carries every fact a
 * Section 138 file needs, said the way clients actually say them.
 */
import type { LangCode, TranscriptLine } from "../types";

export interface SampleMeeting {
  id: string;
  title: string;
  /** ISO datetime, Lucknow time */
  startedAt: string;
  durationSec: number;
  language: LangCode;
  participants: string[];
  lines: TranscriptLine[];
  source: "sample";
}

const A = (at: string, text: string): TranscriptLine => ({ at, speaker: "Advocate", text });
const C = (at: string, text: string): TranscriptLine => ({ at, speaker: "Client", text });

const ADVOCATE = "Adv. Anjali Mishra";

export function sampleMeetings(): SampleMeeting[] {
  return [
    {
      // Hinglish; the client corrects the amount and is unsure of the cheque date.
      id: "mtg-upadhyay",
      title: "Sanjay Upadhyay · first consultation",
      startedAt: "2026-12-03T17:35:00+05:30",
      durationSec: 162,
      language: "hi-IN",
      participants: [ADVOCATE, "Sanjay Upadhyay"],
      lines: [
        A("00:03", "Namaste Upadhyay ji, aaiye baithiye. Bataiye, kya pareshani hai?"),
        C("00:08", "Namaste madam. Ek cheque bounce ho gaya hai, isi silsile mein aaya hoon."),
        A("00:14", "Pehle apna poora naam aur pata bata dijiye, record ke liye."),
        C("00:18", "Sanjay Upadhyay. Jankipuram Sector H, Lucknow. Pitaji ka naam Kamla Kant Upadhyay."),
        A("00:29", "Aur cheque kisne diya tha?"),
        C("00:32", "Rajan Bhalla. Rajajipuram mein rehta hai, mera purana colleague hai. Usko second-hand car leni thi, toh maine udhaar diya tha."),
        A("00:45", "Kitna diya tha?"),
        C("00:47", "Ek lakh assi hazaar... nahi nahi, ek lakh pachhattar hazaar. Paanch hazaar usne pehle hi lauta diye the, toh cheque 1,75,000 ka hai."),
        A("01:02", "Cheque number aur bank?"),
        C("01:05", "Number hai 213467. ICICI Bank, Rajajipuram branch ka."),
        A("01:13", "Cheque pe date kya likhi hai?"),
        C("01:16", "28 October... ya 29? Pakka yaad nahi madam. Photo phone mein hai, ek minute."),
        C("01:27", "Haan, 28 October 2026 likha hai."),
        A("01:31", "Theek hai. Aapne cheque kahan aur kab lagaya?"),
        C("01:35", "Bank of Baroda, Jankipuram branch mein, wahin mera account hai. 12 November ko jama kiya."),
        C("01:46", "14 November ko bounce ho gaya. Memo pe likha tha funds insufficient."),
        A("01:55", "Memo aapke haath mein kab aaya?"),
        C("01:58", "17 November ko. Bank ne SMS kiya tha, main jaake le aaya."),
        A("02:06", "Rajan ji ke pitaji ka naam pata hai?"),
        C("02:09", "Inderjeet Bhalla. Unki Rajajipuram mein hardware ki dukaan hai."),
        A("02:17", "Notice abhi tak gaya hai?"),
        C("02:20", "Nahi madam, isiliye aapke paas aaya hoon."),
        A("02:25", "Theek hai. Memo 17 November ko mila hai, toh notice 17 December tak har haal mein jaana chahiye. Kal hi draft kar dete hain."),
      ],
      source: "sample",
    },
    {
      // Entirely in Devanagari Hindi.
      id: "mtg-trivedi",
      title: "महेंद्र नाथ त्रिवेदी · पहली मुलाक़ात",
      startedAt: "2026-12-05T11:10:00+05:30",
      durationSec: 128,
      language: "hi-IN",
      participants: [ADVOCATE, "Mahendra Nath Trivedi"],
      lines: [
        A("00:02", "नमस्ते त्रिवेदी जी, आइए बैठिए।"),
        C("00:05", "नमस्ते मैडम। मेरा नाम महेंद्र नाथ त्रिवेदी है, राजेंद्र नगर, लखनऊ में रहता हूँ।"),
        A("00:12", "जी, बताइए क्या मामला है?"),
        C("00:15", "रविकांत गौतम नाम के एक सज्जन हैं, मुंशी पुलिया, इंदिरा नगर में रहते हैं। उन्हें जनरल स्टोर खोलना था, तो मैंने उन्हें ढाई लाख रुपये उधार दिए थे।"),
        A("00:31", "कोई लिखा-पढ़ी हुई थी?"),
        C("00:34", "हाँ, एक इकरारनामा है, और पैसे बैंक से ट्रांसफ़र किए थे। लौटाने के लिए उन्होंने चेक दिया।"),
        A("00:45", "चेक का नंबर और तारीख़?"),
        C("00:48", "चेक नंबर 334512 है। तारीख़ 5 नवंबर 2026 डाली थी।"),
        A("00:57", "किस बैंक का है?"),
        C("00:59", "इंडियन बैंक, मुंशी पुलिया शाखा का।"),
        A("01:05", "आपने कहाँ लगाया?"),
        C("01:07", "मेरा खाता भारतीय स्टेट बैंक की राजेंद्र नगर शाखा में है। वहीं 16 नवंबर को जमा किया।"),
        C("01:18", "18 नवंबर को चेक लौट आया। मेमो पर लिखा था अपर्याप्त निधि।"),
        A("01:27", "मेमो आपको किस दिन मिला?"),
        C("01:30", "20 नवंबर को, बैंक से डाक द्वारा आया था।"),
        A("01:37", "आपके पिताजी का नाम?"),
        C("01:39", "स्वर्गीय गोपी नाथ त्रिवेदी।"),
        A("01:44", "और रविकांत जी के पिताजी का?"),
        C("01:47", "छोटे लाल गौतम। वे भी उसी मकान में रहते हैं।"),
        A("01:54", "ठीक है। नोटिस 20 दिसंबर तक भेजना ज़रूरी है। हम सोमवार तक भेज देंगे।"),
      ],
      source: "sample",
    },
    {
      // Urdu-flavoured Hindi, in Roman script.
      id: "mtg-rizvi",
      title: "Zafar Abbas Rizvi · first consultation",
      startedAt: "2026-12-02T16:20:00+05:30",
      durationSec: 141,
      language: "ur-IN",
      participants: [ADVOCATE, "Zafar Abbas Rizvi"],
      lines: [
        A("00:03", "Aadaab Rizvi ji, tashreef rakhiye. Farmaiye, kya masla hai?"),
        C("00:09", "Aadaab. Main Zafar Abbas Rizvi, Daulatganj, Lucknow se. Ek cheque ka masla hai, madam."),
        C("00:17", "Mohammad Kamran Siddiqui, Khurram Nagar mein rehte hain. Unki sahabzaadi ki shaadi thi, toh unhone chaar lakh rupaye qarz liye the."),
        A("00:31", "Qarz kab diya tha aapne?"),
        C("00:34", "Yahi koi March mein. Waada tha ki Eid ke baad lauta denge."),
        A("00:42", "Phir cheque diya?"),
        C("00:44", "Ji haan. Cheque number 078812, Union Bank of India, Khurram Nagar shaakh ka. Tareekh pandrah October."),
        A("00:57", "Aapne kis bank mein lagaya?"),
        C("01:00", "Bank of Baroda, Daulatganj shaakh. Wahan mera khaata hai. Chhah November ko jama kiya."),
        C("01:11", "Nau November ko wapas aa gaya. Memo mein likha tha, payment stopped by drawer. Yaani unhone khud rukwa diya."),
        A("01:23", "Ji, ise stop payment kehte hain. Memo aapko kab mila?"),
        C("01:27", "Gyarah November ko. Bank waalon ne bulaya tha."),
        A("01:34", "Kamran sahab ke walid ka naam?"),
        C("01:37", "Abdul Majeed Siddiqui. Marhoom hain, lekin naam yahi hai."),
        A("01:44", "Aur aapke walid?"),
        C("01:46", "Syed Mohsin Abbas Rizvi."),
        A("01:51", "Koi notice bheja hai aapne?"),
        C("01:54", "Ji nahi, abhi tak nahi. Main samajh raha tha shayad baat-cheet se hal ho jaaye."),
        A("02:03", "Waqt kam hai, Rizvi ji. Memo gyarah November ko mila, toh notice gyarah December tak har haal mein jaana chahiye."),
      ],
      source: "sample",
    },
    {
      // English-speaking business owner; a supplier's unpaid-invoice cheque. Notice already served.
      id: "mtg-nair",
      title: "Vikram Nair (Nair Packaging) · first consultation",
      startedAt: "2026-12-04T15:00:00+05:30",
      durationSec: 139,
      language: "en-IN",
      participants: [ADVOCATE, "Vikram Nair"],
      lines: [
        A("00:02", "Good afternoon, Nair ji. Please have a seat."),
        C("00:06", "Good afternoon. I'm Vikram Nair, director of Nair Packaging Industries. We're in the Chinhat Industrial Area, Lucknow."),
        A("00:15", "What's the dispute?"),
        C("00:17", "We supply printed sweet boxes to Kesarwani Sweets and Namkeen in Aminabad. The proprietor is Saurabh Kesarwani. Four invoices from August and September are unpaid."),
        C("00:31", "The total is three lakh eighty-five thousand rupees. Rs 3,85,000."),
        A("00:38", "And he gave you a cheque for that amount?"),
        C("00:41", "Yes. Cheque number 640218, drawn on Axis Bank, Aminabad branch, dated 30th September 2026."),
        A("00:52", "When did you deposit it?"),
        C("00:54", "On 3rd November, at our Kotak Mahindra Bank account, Chinhat branch. He had asked us to wait till after Diwali."),
        C("01:06", "It was returned on 5th November. The memo says payment stopped by drawer."),
        A("01:14", "When did you receive the return memo?"),
        C("01:17", "On 7th November. Our accounts person collected it from the branch."),
        A("01:24", "Did you send any legal notice?"),
        C("01:27", "Our previous lawyer sent one on 18th November by speed post. The tracking shows it was delivered on 23rd November."),
        A("01:39", "Good, that's within thirty days. And he hasn't paid since?"),
        C("01:43", "Not a rupee. He says the boxes were defective, which is nonsense. He used every one of them."),
        A("01:52", "I'll need your father's name and his, for the complaint."),
        C("01:56", "My father is Gopalan Nair. His father is Ram Babu Kesarwani, I've seen it on his GST papers."),
        A("02:06", "Fifteen days from the 23rd end on 8th December. We can file from the 9th onwards, and the last date will be 9th January."),
      ],
      source: "sample",
    },
    {
      // A Bengali fish trader whose Hindi is threaded with Bengali.
      id: "mtg-ghosh",
      title: "Tapas Kumar Ghosh · first consultation",
      startedAt: "2026-12-05T18:10:00+05:30",
      durationSec: 124,
      language: "bn-IN",
      participants: [ADVOCATE, "Tapas Kumar Ghosh"],
      lines: [
        A("00:02", "Aaiye Ghosh ji, baithiye. Kaise hain?"),
        C("00:05", "Bhalo, madam... theek hoon. Ami Tapas Kumar Ghosh, Kaiserbagh, Lucknow mein machh ka dokan hai, matlab machhli ki dukaan."),
        A("00:16", "Haan, bataiye kya hua?"),
        C("00:18", "Charbagh mein Bablu Sahu ka hotel hai, Maa Tara Hotel. Usko roz rohu, katla supply karta tha. Ek lakh das hazaar taka baaki ho gaya."),
        C("00:32", "Bolchhi bolchhi, de dega de dega. Phir ek cheque diya, number 503921."),
        A("00:41", "Kis bank ka cheque hai?"),
        C("00:43", "Bank of India, Charbagh branch. Date aath November, 2026."),
        A("00:51", "Aapne kahan jama kiya?"),
        C("00:53", "Amar khata Bandhan Bank mein hai, Kaiserbagh branch. Bees November ko jama kiya."),
        C("01:03", "Ekdom agle din, ikkis November ko, cheque phirot aa gaya. Bank bola account closed hai. Khata bondho."),
        A("01:15", "Memo kab mila aapko?"),
        C("01:17", "Chobbish... chaubis November ko. Bank wala dada diya."),
        A("01:24", "Aapke pitaji ka naam?"),
        C("01:26", "Baba ka naam Haradhan Ghosh. Swargiya. Hum log Nadia se hain, Bengal, lekin pandrah saal se Lucknow mein."),
        A("01:38", "Aur Bablu Sahu ke pitaji?"),
        C("01:40", "Shyam Lal Sahu. Hotel unhi ke naam pe tha pehle."),
        A("01:47", "Account band karke cheque dena, yeh to saaf maamla hai. Notice 24 December tak chala jaana chahiye."),
        C("01:56", "Haan madam, apni jo bhalo bujhen. Taka ta phirot chai, bas."),
      ],
      source: "sample",
    },
  ];
}
