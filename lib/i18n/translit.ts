/**
 * Roman ⇄ Devanagari for Indian personal names, places and court vocabulary.
 *
 *   toDevanagari("Ramesh Gupta") → "रमेश गुप्ता"
 *   toRoman("हज़रतगंज")          → "Hazratganj"
 *   searchKey("गुप्ता जी")        → "gupta"
 *
 * A lexicon of common North-Indian names, UP cities and Lucknow localities gives the
 * spellings people expect; phonetic rules (Hinglish → Devanagari) and schwa deletion
 * (Devanagari → Roman) handle everything else.
 */

/* ------------------------------------------------------------------ lexicon */

type Kind = "first" | "surname" | "city" | "locality" | "word";

interface Entry {
  hi: string;
  kind: Kind;
  /** Roman key of the city a locality belongs to */
  city?: string;
}

const FIRST_NAMES = `ramesh=रमेश|suresh=सुरेश|mahesh=महेश|naresh=नरेश|dinesh=दिनेश|rakesh=राकेश|mukesh=मुकेश|
rajesh=राजेश|umesh=उमेश|ganesh=गणेश|yogesh=योगेश|brijesh=बृजेश|kamlesh=कमलेश|hitesh=हितेश|ritesh=रितेश|
nitesh=नितेश|lokesh=लोकेश|sanjay=संजय|vijay=विजय|ajay=अजय|akshay=अक्षय|abhay=अभय|uday=उदय|vinay=विनय|
vinod=विनोद|pramod=प्रमोद|manoj=मनोज|anil=अनिल|sunil=सुनील|sushil=सुशील|kapil=कपिल|nikhil=निखिल|rahul=राहुल|
rohit=रोहित|mohit=मोहित|sumit=सुमित|amit=अमित|ankit=अंकित|arpit=अर्पित|ashish=आशीष|manish=मनीष|satish=सतीश|
harish=हरीश|girish=गिरीश|jagdish=जगदीश|ram=राम|shyam=श्याम|om=ओम|prakash=प्रकाश|prasad=प्रसाद|mohan=मोहन|
sohan=सोहन|rohan=रोहन|krishna=कृष्ण|gopal=गोपाल|govind=गोविंद|deepak=दीपक|alok=आलोक|ashok=अशोक|vivek=विवेक|
pankaj=पंकज|neeraj=नीरज|dheeraj=धीरज|suraj=सूरज|raj=राज|rajendra=राजेंद्र|surendra=सुरेंद्र|narendra=नरेंद्र|
mahendra=महेंद्र|virendra=वीरेंद्र|devendra=देवेंद्र|jitendra=जितेंद्र|dharmendra=धर्मेंद्र|shailendra=शैलेंद्र|
ravi=रवि|hari=हरि|shiv=शिव|shankar=शंकर|anand=आनंद|arvind=अरविंद|ashutosh=आशुतोष|santosh=संतोष|subhash=सुभाष|
kailash=कैलाश|avinash=अविनाश|vikas=विकास|vishal=विशाल|gaurav=गौरव|saurabh=सौरभ|sachin=सचिन|nitin=नितिन|
tarun=तरुण|varun=वरुण|arun=अरुण|karan=करण|arjun=अर्जुन|aman=अमन|anuj=अनुज|prashant=प्रशांत|hemant=हेमंत|
lalit=ललित|sudhir=सुधीर|pradeep=प्रदीप|sandeep=संदीप|kuldeep=कुलदीप|dilip=दिलीप|harsh=हर्ष|akash=आकाश|
vipin=विपिन|sharad=शरद|chandra=चंद्र|chand=चंद|kumar=कुमार|lal=लाल|nath=नाथ|narayan=नारायण|bahadur=बहादुर|
dev=देव|dutt=दत्त|kishore=किशोर|kishor=किशोर|jai=जय|jay=जय|brij=बृज|yashpal=यशपाल|mohammad=मोहम्मद|
mohammed=मोहम्मद|mohd=मोहम्मद|ahmad=अहमद|ahmed=अहमद|salim=सलीम|rahim=रहीम|iqbal=इक़बाल|imran=इमरान|
irfan=इरफ़ान|arif=आरिफ़|javed=जावेद|nasir=नासिर|aslam=असलम|rizwan=रिज़वान|faisal=फ़ैसल|shahid=शाहिद|
anjali=अंजलि|priya=प्रिया|pooja=पूजा|neha=नेहा|sunita=सुनीता|anita=अनीता|kavita=कविता|savita=सविता|
geeta=गीता|seema=सीमा|rekha=रेखा|meena=मीना|rita=रीता|asha=आशा|usha=उषा|shanti=शांति|kamla=कमला|
sarita=सरिता|poonam=पूनम|nisha=निशा|preeti=प्रीति|shalini=शालिनी|mamta=ममता|suman=सुमन|kiran=किरण|
radha=राधा|sita=सीता|lakshmi=लक्ष्मी|saroj=सरोज|sudha=सुधा|vandana=वंदना|archana=अर्चना|jyoti=ज्योति|
manju=मंजू|rani=रानी|shobha=शोभा|vimla=विमला|nirmala=निर्मला|pushpa=पुष्पा|deepa=दीपा|madhu=मधु|
rashmi=रश्मि|swati=स्वाति|shweta=श्वेता|ritu=ऋतु|alka=अलका`;

const SURNAMES = `gupta=गुप्ता|verma=वर्मा|varma=वर्मा|sharma=शर्मा|mishra=मिश्रा|misra=मिश्रा|tiwari=तिवारी|
tewari=तिवारी|tripathi=त्रिपाठी|pandey=पांडेय|pande=पांडे|dubey=दुबे|chaubey=चौबे|shukla=शुक्ला|
srivastava=श्रीवास्तव|shrivastava=श्रीवास्तव|saxena=सक्सेना|agarwal=अग्रवाल|aggarwal=अग्रवाल|agrawal=अग्रवाल|
yadav=यादव|singh=सिंह|chauhan=चौहान|rathore=राठौर|rajput=राजपूत|thakur=ठाकुर|jain=जैन|bansal=बंसल|
goel=गोयल|goyal=गोयल|mittal=मित्तल|garg=गर्ग|singhal=सिंघल|arora=अरोड़ा|khanna=खन्ना|kapoor=कपूर|kapur=कपूर|
malhotra=मल्होत्रा|mehra=मेहरा|chopra=चोपड़ा|bhatia=भाटिया|sethi=सेठी|ahuja=आहूजा|tandon=टंडन|kohli=कोहली|
sinha=सिन्हा|maurya=मौर्य|patel=पटेल|shah=शाह|mehta=मेहता|joshi=जोशी|bajpai=बाजपेयी|vajpayee=वाजपेयी|
awasthi=अवस्थी|dixit=दीक्षित|dwivedi=द्विवेदी|chaturvedi=चतुर्वेदी|trivedi=त्रिवेदी|upadhyay=उपाध्याय|
pathak=पाठक|rastogi=रस्तोगी|kushwaha=कुशवाहा|nigam=निगम|rawat=रावत|negi=नेगी|bisht=बिष्ट|khan=ख़ान|
ansari=अंसारी|siddiqui=सिद्दीक़ी|qureshi=क़ुरैशी|rizvi=रिज़वी|naqvi=नक़वी|hussain=हुसैन|husain=हुसैन|
sheikh=शेख़|pal=पाल|rao=राव|das=दास|nishad=निषाद|gautam=गौतम|bhardwaj=भारद्वाज|vishwakarma=विश्वकर्मा|
sahu=साहू|soni=सोनी|mathur=माथुर|kashyap=कश्यप|katiyar=कटियार|sachan=सचान|jaiswal=जायसवाल|rai=राय|
seth=सेठ|chandel=चंदेल|tomar=तोमर|sengar=सेंगर|prajapati=प्रजापति|kesarwani=केसरवानी|ojha=ओझा|jha=झा|
chaudhary=चौधरी|choudhary=चौधरी|bhatt=भट्ट|purohit=पुरोहित|dutta=दत्ता|tyagi=त्यागी|khandelwal=खंडेलवाल|
maheshwari=माहेश्वरी|bhargava=भार्गव|kakkar=कक्कड़|lodhi=लोधी`;

const CITIES = `lucknow=लखनऊ|kanpur=कानपुर|varanasi=वाराणसी|banaras=वाराणसी|prayagraj=प्रयागराज|allahabad=प्रयागराज|
agra=आगरा|meerut=मेरठ|ghaziabad=ग़ाज़ियाबाद|noida=नोएडा|gorakhpur=गोरखपुर|bareilly=बरेली|aligarh=अलीगढ़|
moradabad=मुरादाबाद|jhansi=झांसी|ayodhya=अयोध्या|faizabad=फ़ैज़ाबाद|sitapur=सीतापुर|hardoi=हरदोई|unnao=उन्नाव|
raebareli=रायबरेली|rae bareli=रायबरेली|barabanki=बाराबंकी|sultanpur=सुल्तानपुर|gonda=गोंडा|bahraich=बहराइच|
lakhimpur=लखीमपुर|shahjahanpur=शाहजहांपुर|mathura=मथुरा|firozabad=फ़िरोज़ाबाद|etawah=इटावा|mainpuri=मैनपुरी|
azamgarh=आज़मगढ़|jaunpur=जौनपुर|mirzapur=मिर्ज़ापुर|basti=बस्ती|deoria=देवरिया|ballia=बलिया|ghazipur=ग़ाज़ीपुर|
saharanpur=सहारनपुर|muzaffarnagar=मुज़फ़्फ़रनगर|rampur=रामपुर|budaun=बदायूं|pilibhit=पीलीभीत|banda=बांदा|
etah=एटा|amethi=अमेठी|pratapgarh=प्रतापगढ़|kannauj=कन्नौज|farrukhabad=फ़र्रुख़ाबाद|delhi=दिल्ली|
new delhi=नई दिल्ली|jaipur=जयपुर|indore=इंदौर|bhopal=भोपाल|patna=पटना|dehradun=देहरादून|mumbai=मुंबई|
kolkata=कोलकाता`;

/** Localities, grouped by the city they belong to ("" = found in many cities). */
const LOCALITIES: Record<string, string> = {
  lucknow: `aminabad=अमीनाबाद|hazratganj=हज़रतगंज|gomti nagar=गोमती नगर|gomtinagar=गोमती नगर|mahanagar=महानगर|
aliganj=अलीगंज|alambagh=आलमबाग|indira nagar=इंदिरा नगर|indiranagar=इंदिरा नगर|chowk=चौक|chauk=चौक|
aishbagh=ऐशबाग|naka hindola=नाका हिंडोला|naka=नाका|rajajipuram=राजाजीपुरम|kapoorthala=कपूरथला|
vikas nagar=विकास नगर|jankipuram=जानकीपुरम|charbagh=चारबाग|nishatganj=निशातगंज|daliganj=डालीगंज|
thakurganj=ठाकुरगंज|husainganj=हुसैनगंज|hussainganj=हुसैनगंज|lalbagh=लालबाग|kaiserbagh=क़ैसरबाग|
qaiserbagh=क़ैसरबाग|telibagh=तेलीबाग|ashiyana=आशियाना|aashiana=आशियाना|chinhat=चिनहट|
vibhuti khand=विभूति खंड|krishna nagar=कृष्णा नगर|sarojini nagar=सरोजिनी नगर|rajendra nagar=राजेंद्र नगर|
nirala nagar=निराला नगर|khadra=खदरा|nakhas=नख़ास|yahiyaganj=याहियागंज|babuganj=बाबूगंज|narhi=नरही|
ganeshganj=गणेशगंज|kursi road=कुर्सी रोड|sitapur road=सीतापुर रोड|faizabad road=फ़ैज़ाबाद रोड|
gomti nagar extension=गोमती नगर एक्सटेंशन|vrindavan yojana=वृंदावन योजना|transport nagar=ट्रांसपोर्ट नगर|
dubagga=दुबग्गा|mohanlalganj=मोहनलालगंज|malihabad=मलिहाबाद|bakshi ka talab=बख़्शी का तालाब`,
  kanpur: `swaroop nagar=स्वरूप नगर|kidwai nagar=किदवई नगर|kakadeo=काकादेव|govind nagar=गोविंद नगर|
arya nagar=आर्य नगर|kalyanpur=कल्याणपुर`,
  varanasi: `lanka=लंका|sigra=सिगरा|godowlia=गोदौलिया`,
  "": `civil lines=सिविल लाइंस|sadar=सदर|cantt=कैंट|cantonment=छावनी`,
};

const WORDS = `nagar=नगर|ganj=गंज|bagh=बाग़|road=रोड|marg=मार्ग|colony=कॉलोनी|vihar=विहार|puram=पुरम|khand=खंड|
sector=सेक्टर|mohalla=मोहल्ला|bazar=बाज़ार|bazaar=बाज़ार|gali=गली|chauraha=चौराहा|extension=एक्सटेंशन|
enclave=एन्क्लेव|apartment=अपार्टमेंट|apartments=अपार्टमेंट्स|bank=बैंक|branch=शाखा|traders=ट्रेडर्स|
trader=ट्रेडर|enterprises=एंटरप्राइज़ेज़|textiles=टेक्सटाइल्स|stores=स्टोर्स|store=स्टोर|sons=संस|
company=कंपनी|industries=इंडस्ट्रीज़|agency=एजेंसी|agencies=एजेंसीज़|jewellers=ज्वैलर्स|motors=मोटर्स|
electronics=इलेक्ट्रॉनिक्स|garments=गारमेंट्स|medical=मेडिकल|market=मार्केट|shri=श्री|shree=श्री|sri=श्री|
smt=श्रीमती|late=स्वर्गीय|mr=श्री|and=एंड|national=नेशनल|state=स्टेट|of=ऑफ़|india=इंडिया`;

/** Roman key → entry */
const LEX = new Map<string, Entry>();
/** folded Devanagari → canonical Roman */
const REV = new Map<string, string>();
/** folded Devanagari → entry */
const LEX_HI = new Map<string, Entry>();

/** Folds nukta / chandrabindu / joiner variants so lookups survive spelling drift. */
function fold(s: string): string {
  return s
    .normalize("NFC")
    .normalize("NFD")
    .replace(/़/g, "")
    .replace(/ँ/g, "ं")
    .replace(/[‌‍]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titleCase(s: string): string {
  return s.replace(/(^|[\s(\-/])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
}

function load(list: string, kind: Kind, city?: string) {
  for (const raw of list.split("|")) {
    const pair = raw.trim();
    if (!pair) continue;
    const [en, hiRaw] = pair.split("=");
    const key = en.trim().toLowerCase();
    const hi = hiRaw.trim().normalize("NFC");
    if (!LEX.has(key)) LEX.set(key, { hi, kind, city });
    const f = fold(hi);
    if (!REV.has(f)) REV.set(f, titleCase(key));
    if (!LEX_HI.has(f)) LEX_HI.set(f, { hi, kind, city });
  }
}

load(FIRST_NAMES, "first");
load(SURNAMES, "surname");
load(CITIES, "city");
for (const [city, list] of Object.entries(LOCALITIES)) load(list, "locality", city || undefined);
load(WORDS, "word");
for (const k of ["lucknow", "kanpur", "varanasi"]) {
  const e = LEX.get(k);
  if (e) e.city = k;
}

/** Hindi → English terms that should be translated, not transliterated. */
const GLOSSARY: [string, string][] = [
  ["भारतीय स्टेट बैंक", "State Bank of India"],
  ["स्टेट बैंक ऑफ़ इंडिया", "State Bank of India"],
  ["पंजाब नेशनल बैंक", "Punjab National Bank"],
  ["पंजाब एंड सिंध बैंक", "Punjab & Sind Bank"],
  ["बैंक ऑफ़ बड़ौदा", "Bank of Baroda"],
  ["केनरा बैंक", "Canara Bank"],
  ["एचडीएफ़सी बैंक", "HDFC Bank"],
  ["आईसीआईसीआई बैंक", "ICICI Bank"],
  ["एक्सिस बैंक", "Axis Bank"],
  ["कोटक महिंद्रा बैंक", "Kotak Mahindra Bank"],
  ["यूनियन बैंक ऑफ़ इंडिया", "Union Bank of India"],
  ["सेंट्रल बैंक ऑफ़ इंडिया", "Central Bank of India"],
  ["बैंक ऑफ़ इंडिया", "Bank of India"],
  ["बैंक ऑफ़ महाराष्ट्र", "Bank of Maharashtra"],
  ["इंडियन ओवरसीज़ बैंक", "Indian Overseas Bank"],
  ["इंडियन बैंक", "Indian Bank"],
  ["यूको बैंक", "UCO Bank"],
  ["आईडीबीआई बैंक", "IDBI Bank"],
  ["यस बैंक", "Yes Bank"],
  ["इंडसइंड बैंक", "IndusInd Bank"],
  ["आईडीएफ़सी फ़र्स्ट बैंक", "IDFC First Bank"],
  ["बंधन बैंक", "Bandhan Bank"],
  ["फ़ेडरल बैंक", "Federal Bank"],
  ["इलाहाबाद बैंक", "Allahabad Bank"],
  ["आर्यावर्त बैंक", "Aryavart Bank"],
  ["अपर मुख्य न्यायिक मजिस्ट्रेट", "Additional Chief Judicial Magistrate"],
  ["मुख्य न्यायिक मजिस्ट्रेट", "Chief Judicial Magistrate"],
  ["न्यायिक मजिस्ट्रेट प्रथम श्रेणी", "Judicial Magistrate First Class"],
  ["विशेष न्यायिक मजिस्ट्रेट", "Special Judicial Magistrate"],
  ["न्यायिक मजिस्ट्रेट", "Judicial Magistrate"],
  ["अपर्याप्त निधि", "Funds Insufficient"],
  ["आहर्ता द्वारा भुगतान रोका गया", "Payment Stopped by Drawer"],
  ["हस्ताक्षर भिन्न", "Signature Differs"],
  ["खाता बंद", "Account Closed"],
  ["व्यवस्था से अधिक", "Exceeds Arrangement"],
  ["अपने कपड़ा व्यवसाय की आवश्यकता", "the needs of his cloth business"],
  ["अपने व्यवसाय की आवश्यकता", "the needs of his business"],
  ["माल की आपूर्ति के बकाया भुगतान", "outstanding payment for goods supplied"],
  ["मकान की मरम्मत", "repair of his house"],
  ["मकान निर्माण की आवश्यकता", "construction of his house"],
  ["मकान ख़रीदने की आवश्यकता", "purchase of a house"],
  ["मकान की आवश्यकता", "the needs of his house"],
  ["अपनी पुत्री के विवाह की आवश्यकता", "the marriage of his daughter"],
  ["अपने पुत्र के विवाह की आवश्यकता", "the marriage of his son"],
  ["अपनी बहन के विवाह की आवश्यकता", "the marriage of his sister"],
  ["पारिवारिक विवाह की आवश्यकता", "a marriage in his family"],
  ["इलाज की आवश्यकता", "medical treatment"],
  ["बच्चों की पढ़ाई की आवश्यकता", "his children's education"],
  ["शाखा", "Branch"],
  ["श्रीमती", "Smt."],
  ["श्री", "Shri"],
  ["स्वर्गीय", "Late"],
  ["नई दिल्ली", "New Delhi"],
];

const PHRASE = new Map<string, string>();
for (const [hi, en] of GLOSSARY) PHRASE.set(fold(hi), en);
for (const [f, en] of REV) if (!PHRASE.has(f)) PHRASE.set(f, en);
const MAX_PHRASE_WORDS = Math.max(...[...PHRASE.keys()].map((k) => k.split(" ").length));

/* ------------------------------------------------------- lexicon helpers */

export interface PlaceInfo {
  /** Devanagari spelling */
  hi: string;
  /** canonical Roman spelling */
  en: string;
  /** Devanagari name of the city it is in (itself, for a city) */
  cityHi: string | null;
  isCity: boolean;
}

function lexEntry(s: string): Entry | null {
  const t = s.trim();
  if (!t) return null;
  if (/[ऀ-ॿ]/.test(t)) return LEX_HI.get(fold(t)) ?? null;
  return LEX.get(t.toLowerCase().replace(/\s+/g, " ")) ?? null;
}

/** A known city or locality, given in Roman or Devanagari. */
export function lookupPlace(s: string): PlaceInfo | null {
  const e = lexEntry(s);
  if (!e || (e.kind !== "city" && e.kind !== "locality")) return null;
  const cityEntry = e.city ? LEX.get(e.city) : null;
  return {
    hi: e.hi,
    en: REV.get(fold(e.hi)) ?? titleCase(s.toLowerCase()),
    cityHi: e.kind === "city" ? e.hi : cityEntry?.hi ?? null,
    isCity: e.kind === "city",
  };
}

/** "first" / "surname" when the word is a known personal name. */
export function nameKind(s: string): "first" | "surname" | null {
  const e = lexEntry(s);
  return e && (e.kind === "first" || e.kind === "surname") ? e.kind : null;
}

/* ---------------------------------------------------- Roman → Devanagari */

const LETTER_NAMES: Record<string, string> = {
  a: "ए", b: "बी", c: "सी", d: "डी", e: "ई", f: "एफ़", g: "जी", h: "एच", i: "आई", j: "जे", k: "के", l: "एल",
  m: "एम", n: "एन", o: "ओ", p: "पी", q: "क्यू", r: "आर", s: "एस", t: "टी", u: "यू", v: "वी", w: "डब्ल्यू",
  x: "एक्स", y: "वाई", z: "ज़ेड",
};

const R_VOWELS: [string, string, string][] = [
  ["aa", "आ", "ा"], ["ai", "ऐ", "ै"], ["au", "औ", "ौ"], ["ee", "ई", "ी"], ["ii", "ई", "ी"],
  ["oo", "ऊ", "ू"], ["uu", "ऊ", "ू"], ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"],
  ["e", "ए", "े"], ["o", "ओ", "ो"],
];
const R_CONS: [string, string][] = [
  ["chh", "छ"], ["ksh", "क्ष"], ["kh", "ख"], ["gh", "घ"], ["ch", "च"], ["jh", "झ"], ["th", "थ"], ["dh", "ध"],
  ["ph", "फ"], ["bh", "भ"], ["sh", "श"], ["k", "क"], ["g", "ग"], ["c", "क"], ["j", "ज"], ["t", "त"], ["d", "द"],
  ["n", "न"], ["p", "प"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"], ["v", "व"], ["w", "व"],
  ["s", "स"], ["h", "ह"], ["f", "फ़"], ["z", "ज़"], ["q", "क़"], ["x", "क्स"],
];
/** consonants before which a vowel + n is written as anusvara (संजय, गंज, चंद्र) */
const NASAL_BEFORE = new Set(["क", "ख", "ग", "घ", "च", "छ", "ज", "झ", "त", "थ", "द", "ध", "प", "फ", "ब", "भ", "स", "श"]);
/** Roman compound suffixes, transliterated on their own (Hazrat|ganj, Rama|pur) */
const R_SUFFIXES = ["nagar", "ganj", "pur", "bagh", "abad", "garh", "puram", "khand", "vihar"];

type RTok = { kind: "C"; dev: string } | { kind: "V"; key: string; indep: string; matra: string };

function romanTokens(w: string): RTok[] {
  const out: RTok[] = [];
  let i = 0;
  outer: while (i < w.length) {
    for (const [k, indep, matra] of R_VOWELS) {
      if (w.startsWith(k, i)) {
        out.push({ kind: "V", key: k, indep, matra });
        i += k.length;
        continue outer;
      }
    }
    for (const [k, dev] of R_CONS) {
      if (w.startsWith(k, i)) {
        out.push({ kind: "C", dev });
        i += k.length;
        continue outer;
      }
    }
    i++; // anything else is dropped
  }
  return out;
}

function vowelTok(key: string): RTok {
  const v = R_VOWELS.find(([k]) => k === key)!;
  return { kind: "V", key, indep: v[1], matra: v[2] };
}

/** Rule-based transliteration of one lowercase Roman word. */
function devanagariWord(word: string): string {
  let w = word.toLowerCase().replace(/ck/g, "k").replace(/[^a-z]/g, "");
  if (!w) return "";
  // compound suffixes: Hazrat|ganj, Sultan|pur
  for (const suf of R_SUFFIXES) {
    if (w.length > suf.length + 2 && w.endsWith(suf)) {
      const head = w.slice(0, -suf.length);
      if (suf === "abad") return devanagariWord(head + "a") + "बाद";
      return devanagariWord(head) + (LEX.get(suf)?.hi ?? devanagariWord(suf));
    }
  }
  if (w.length > 3 && /[^aeiou]ey$/.test(w)) w = w.slice(0, -1); // Dubey → दुबे
  const toks = romanTokens(w);
  const vowels = toks.filter((t) => t.kind === "V");
  const last = toks.length - 1;

  // a short "a" that Hinglish writes for a long आ
  if (vowels.length === 1 && vowels[0].kind === "V" && vowels[0].key === "a") {
    const vi = toks.indexOf(vowels[0]);
    const after = toks.slice(vi + 1);
    const nasalCluster = after.length >= 2 && after[0].kind === "C" && after[0].dev === "न";
    if (vi > 0 && after.length === 1 && !nasalCluster) toks[vi] = vowelTok("aa"); // Ram, Lal, Nath
  } else if (
    vowels.length >= 2 &&
    toks[last]?.kind === "C" &&
    ["श", "स", "द"].includes((toks[last] as { dev: string }).dev) &&
    toks[last - 1]?.kind === "V" &&
    (toks[last - 1] as { key: string }).key === "a" &&
    toks[last - 2]?.kind === "C"
  ) {
    toks[last - 1] = vowelTok("aa"); // Prakash, Prasad, Vikas
  }

  let out = "";
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const prev = toks[i - 1];
    const next = toks[i + 1];
    if (t.kind === "C") {
      if (t.dev === "न" && prev?.kind === "V" && next?.kind === "C" && NASAL_BEFORE.has(next.dev[0])) {
        out += "ं";
        continue;
      }
      out += t.dev;
      if (next?.kind === "C") {
        const bare = t.dev === "ह" || t.dev === "ज़" || (t.dev === "म" && ["त", "ल"].includes(next.dev));
        if (!bare) out += "्";
      }
      continue;
    }
    // vowel
    const isLast = i === last;
    if (prev?.kind === "C") {
      if (t.key === "a") {
        const conjunctEnd = /ndra$|ndr$/.test(w);
        out += isLast && !conjunctEnd ? "ा" : "";
      } else if (isLast && (t.key === "i")) out += "ी";
      else if (isLast && t.key === "u") out += "ू";
      else out += t.matra;
    } else if (prev?.kind === "V" && t.key === "a" && ["i", "ee", "ii"].includes(prev.key)) {
      out += isLast ? "या" : "य";
    } else if (prev?.kind === "V" && t.key === "a" && isLast) {
      out += "आ";
    } else {
      out += t.indep;
    }
  }
  return out;
}

const SEG_WORDS = new Set(["nagar", "ganj", "bagh", "puram", "khand", "vihar", "marg"]);

/** Split a run-together name into lexicon words: sitaram → sita|ram, omprakash → om|prakash. */
function segment(w: string): string[] | null {
  const n = w.length;
  const best: (string[] | null)[] = Array(n + 1).fill(null);
  best[0] = [];
  for (let i = 0; i < n; i++) {
    const head = best[i];
    if (!head) continue;
    for (let j = i + 2; j <= n; j++) {
      const part = w.slice(i, j);
      const e = LEX.get(part);
      if (!e || (e.kind === "word" && !SEG_WORDS.has(part))) continue;
      const cand = [...head, part];
      if (!best[j] || cand.length < best[j]!.length) best[j] = cand;
    }
  }
  const parts = best[n];
  return parts && parts.length >= 2 && parts.length <= 3 ? parts : null;
}

function devanagariToken(tok: string): string {
  const lower = tok.toLowerCase();
  const hit = LEX.get(lower);
  if (hit) return hit.hi;
  if (tok.length === 1) return LETTER_NAMES[lower] ?? tok;
  if (tok.length <= 5 && tok === tok.toUpperCase() && /^[A-Z]+$/.test(tok)) {
    return [...lower].map((c) => LETTER_NAMES[c] ?? c).join("");
  }
  const parts = segment(lower);
  if (parts) return parts.map((p) => LEX.get(p)!.hi).join("");
  return devanagariWord(lower);
}

/**
 * Hinglish / English spelling of Indian names and places → Devanagari.
 * Non-Latin text passes through unchanged.
 */
export function toDevanagari(roman: string): string {
  if (!roman) return "";
  const s = roman.normalize("NFC");
  const words: { start: number; end: number; text: string }[] = [];
  for (const m of s.matchAll(/[A-Za-z]+/g)) words.push({ start: m.index!, end: m.index! + m[0].length, text: m[0] });
  let out = "";
  let pos = 0;
  for (let i = 0; i < words.length; ) {
    out += s.slice(pos, words[i].start);
    let used = 0;
    for (let k = Math.min(4, words.length - i); k >= 2; k--) {
      const span = words.slice(i, i + k);
      const joinable = span.every((w, j) => j === 0 || /^ +$/.test(s.slice(span[j - 1].end, w.start)));
      if (!joinable) continue;
      const hit = LEX.get(span.map((w) => w.text.toLowerCase()).join(" "));
      if (hit) {
        out += hit.hi;
        used = k;
        break;
      }
    }
    if (!used) {
      out += devanagariToken(words[i].text);
      used = 1;
    }
    pos = words[i + used - 1].end;
    i += used;
  }
  out += s.slice(pos);
  return out.normalize("NFC");
}

/* ---------------------------------------------------- Devanagari → Roman */

const D_CONS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "ळ": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h",
};
const D_NUKTA: Record<string, string> = { "क": "q", "ख": "kh", "ग": "gh", "ज": "z", "ड": "r", "ढ": "rh", "फ": "f", "य": "y" };
/** vowel sign or letter → [medial, final] spelling */
const D_VOWEL: Record<string, [string, string]> = {
  "अ": ["a", "a"], "आ": ["a", "a"], "इ": ["i", "i"], "ई": ["ee", "i"], "उ": ["u", "u"], "ऊ": ["oo", "u"],
  "ऋ": ["ri", "ri"], "ए": ["e", "e"], "ऐ": ["ai", "ai"], "ओ": ["o", "o"], "औ": ["au", "au"], "ऑ": ["o", "o"],
  "ऍ": ["e", "e"],
  "ा": ["a", "a"], "ि": ["i", "i"], "ी": ["ee", "i"], "ु": ["u", "u"], "ू": ["oo", "u"], "ृ": ["ri", "ri"],
  "े": ["e", "e"], "ै": ["ai", "ai"], "ो": ["o", "o"], "ौ": ["au", "au"], "ॉ": ["o", "o"], "ॅ": ["e", "e"],
};
const D_MATRAS = new Set(["ा", "ि", "ी", "ु", "ू", "ृ", "े", "ै", "ो", "ौ", "ॉ", "ॅ"]);
const VIRAMA = "्";
const NUKTA = "़";
const DEV_DIGITS = "०१२३४५६७८९";
/** Devanagari compound suffixes: महा|नगर, सुल्तान|पुर, हज़रत|गंज */
const D_SUFFIXES = ["नगर", "पुरम", "पुर", "गंज", "बाग़", "बाग", "गढ़", "बाद", "खंड", "विहार", "लाल", "नाथ", "प्रसाद", "प्रकाश", "चंद्र", "चंद", "कुमार"].map((s) => s.normalize("NFC"));

interface DUnit {
  c: string;
  /** vowel sign / letter, "" when killed by virama or schwa deletion, "अ" for the inherent vowel */
  v: string;
  schwa: boolean;
  vir: boolean;
  nasal: boolean;
  visarga: boolean;
  lit?: string;
}

function romanCore(w: string): string {
  const chars = [...w.normalize("NFD")];
  const units: DUnit[] = [];
  const lastU = () => units[units.length - 1];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "ज" && chars[i + 1] === VIRAMA && chars[i + 2] === "ञ") {
      units.push({ c: "gy", v: "अ", schwa: true, vir: false, nasal: false, visarga: false });
      i += 2;
      continue;
    }
    if (D_CONS[ch] !== undefined) {
      let c = D_CONS[ch];
      if (chars[i + 1] === NUKTA) {
        c = D_NUKTA[ch] ?? c;
        i++;
      }
      units.push({ c, v: "अ", schwa: true, vir: false, nasal: false, visarga: false });
    } else if (ch === VIRAMA) {
      const u = lastU();
      if (u && !u.lit) Object.assign(u, { v: "", schwa: false, vir: true });
    } else if (D_MATRAS.has(ch)) {
      const u = lastU();
      if (u && !u.lit && u.c) Object.assign(u, { v: ch, schwa: false });
    } else if (D_VOWEL[ch]) {
      units.push({ c: "", v: ch, schwa: false, vir: false, nasal: false, visarga: false });
    } else if (ch === "ं" || ch === "ँ") {
      const u = lastU();
      if (u && !u.lit) u.nasal = true;
    } else if (ch === "ः") {
      const u = lastU();
      if (u && !u.lit) u.visarga = true;
    } else if (ch === NUKTA || ch === "‌" || ch === "‍") {
      continue;
    } else {
      const d = DEV_DIGITS.indexOf(ch);
      units.push({ c: "", v: "", schwa: false, vir: false, nasal: false, visarga: false, lit: d >= 0 ? String(d) : ch === "।" || ch === "॥" ? "." : ch });
    }
  }
  // schwa deletion, right to left: drop the inherent "a" word-finally and in V C _ C V
  const n = units.length;
  const isVowelEnd = (u?: DUnit) => !!u && !u.lit && u.v !== "";
  for (let i = n - 1; i >= 0; i--) {
    const u = units[i];
    if (!u.schwa || u.nasal || !u.c) continue;
    const p = units[i - 1];
    if (i === n - 1) {
      if (!p || p.lit) continue;
      if (p.vir) continue; // चंद्र → chandra
      if (u.c === "y" && ["ि", "ी", "इ", "ई"].includes(p.v)) continue; // भारतीय → bhartiya
      Object.assign(u, { v: "", schwa: false });
      continue;
    }
    const q = units[i + 1];
    if (!p || !q || p.lit || q.lit) continue;
    if (isVowelEnd(p) && q.c && q.v !== "") Object.assign(u, { v: "", schwa: false });
  }
  let out = "";
  for (let i = 0; i < n; i++) {
    const u = units[i];
    if (u.lit !== undefined) {
      out += u.lit;
      continue;
    }
    let c = u.c;
    if (c === "v" && units[i - 1]?.vir) c = "w"; // द्विवेदी → dwivedi
    out += c;
    const final = i === n - 1 || units.slice(i + 1).every((x) => x.lit !== undefined);
    if (u.v === "अ") out += "a";
    else if (u.v) out += D_VOWEL[u.v][final ? 1 : 0];
    if (u.nasal) {
      const nx = units[i + 1];
      out += nx && ["p", "ph", "b", "bh", "m"].includes(nx.c) ? "m" : "n";
    }
    if (u.visarga) out += "h";
  }
  return out;
}

function romanWord(w: string): string {
  const hit = PHRASE.get(fold(w));
  if (hit) return hit;
  const nfc = w.normalize("NFC");
  for (const suf of D_SUFFIXES) {
    if (nfc.endsWith(suf)) {
      const head = nfc.slice(0, nfc.length - suf.length);
      if ([...head].length >= 2 && !head.endsWith(VIRAMA)) {
        const headRoman = PHRASE.get(fold(head))?.toLowerCase() ?? romanCore(head);
        return titleCase(headRoman + (PHRASE.get(fold(suf))?.toLowerCase() ?? romanCore(suf)));
      }
    }
  }
  return titleCase(romanCore(nfc));
}

/**
 * Devanagari → readable, capitalised Roman for English documents.
 * Glossary terms are translated (भारतीय स्टेट बैंक → State Bank of India), known
 * names and places use their usual spelling (लखनऊ → Lucknow), the rest is
 * transliterated with schwa deletion (रमेश → Ramesh). Other text passes through.
 */
export function toRoman(devanagari: string): string {
  if (!devanagari) return "";
  const s = devanagari.normalize("NFC");
  const words: { start: number; end: number; text: string }[] = [];
  for (const m of s.matchAll(/[ऀ-ॣ०-ॿ‌‍]+/g)) {
    words.push({ start: m.index!, end: m.index! + m[0].length, text: m[0] });
  }
  let out = "";
  let pos = 0;
  for (let i = 0; i < words.length; ) {
    out += s.slice(pos, words[i].start).replace(/[।॥]/g, ".");
    let used = 0;
    for (let k = Math.min(MAX_PHRASE_WORDS, words.length - i); k >= 2; k--) {
      const span = words.slice(i, i + k);
      const joinable = span.every((w, j) => j === 0 || /^ +$/.test(s.slice(span[j - 1].end, w.start)));
      if (!joinable) continue;
      const hit = PHRASE.get(fold(span.map((w) => w.text).join(" ")));
      if (hit) {
        out += hit;
        used = k;
        break;
      }
    }
    if (!used) {
      out += romanWord(words[i].text);
      used = 1;
    }
    pos = words[i + used - 1].end;
    i += used;
  }
  out += s.slice(pos).replace(/[।॥]/g, ".");
  return out;
}

/* ------------------------------------------------------------- search key */

const HONORIFICS_HI = /(^|[\s,.;:!?()"'])(?:श्रीमती|श्रीमान|श्री|सुश्री|जी|साहब|साहिब|स्वर्गीय|स्व\.)(?=$|[\s,.;:!?()"'])/gu;
const HONORIFICS_EN = /\b(?:ji|jee|shri|shree|sri|shrimati|srimati|smt|mr|mrs|ms|dr|sahab|saheb|sahib|adv)\b/g;

/**
 * Lowercase, script-neutral key for fuzzy matching: "Gupta", "gupta ji", "गुप्ता" and
 * "GUPTA" all give "gupta".
 */
export function searchKey(text: string): string {
  if (!text) return "";
  let s = text.normalize("NFC");
  if (/[ऀ-ॿ]/.test(s)) {
    s = s.replace(HONORIFICS_HI, "$1 ");
    s = toRoman(s);
  }
  s = s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(HONORIFICS_EN, " ")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return s;
}
