import { describe, expect, it } from "vitest";
import { lookupPlace, nameKind, searchKey, toDevanagari, toRoman } from "@/lib/i18n/translit";

const PAIRS: [string, string][] = [
  ["Ramesh Gupta", "रमेश गुप्ता"],
  ["Suresh Verma", "सुरेश वर्मा"],
  ["Om Prakash Gupta", "ओम प्रकाश गुप्ता"],
  ["Ram Prasad Verma", "राम प्रसाद वर्मा"],
  ["Aminabad", "अमीनाबाद"],
  ["Hazratganj", "हज़रतगंज"],
  ["Mahanagar", "महानगर"],
  ["Gomti Nagar", "गोमती नगर"],
  ["Lucknow", "लखनऊ"],
];

describe("toDevanagari", () => {
  it.each(PAIRS)("%s → %s", (roman, hi) => {
    expect(toDevanagari(roman)).toBe(hi);
  });

  it("keeps punctuation and Devanagari as they are", () => {
    expect(toDevanagari("Mahanagar, Lucknow")).toBe("महानगर, लखनऊ");
    expect(toDevanagari("रमेश Gupta")).toBe("रमेश गुप्ता");
  });

  it("ignores case", () => {
    expect(toDevanagari("RAMESH gupta")).toBe("रमेश गुप्ता");
  });

  it("spells out acronyms and initials", () => {
    expect(toDevanagari("SBI")).toBe("एसबीआई");
    expect(toDevanagari("R. K. Sharma")).toBe("आर. के. शर्मा");
  });

  describe("rules for words outside the lexicon", () => {
    it.each([
      ["Sanjeev", "संजीव"],
      ["Mukund", "मुकुंद"],
      ["Prakhar", "प्रखर"],
      ["Subodh", "सुबोध"],
      ["Anupam", "अनुपम"],
      ["Gajendra", "गजेंद्र"],
      ["Yatendra", "यतेंद्र"],
      ["Mehrotra", "मेहरोत्रा"],
      ["Ankur", "अंकुर"],
      ["Pratibha", "प्रतिभा"],
      ["Hemlata", "हेमलता"],
      ["Kanchan", "कंचन"],
      ["Nandini", "नंदिनी"],
      ["Chetan", "चेतन"],
      ["Neelesh", "नीलेश"],
      ["Brajesh", "ब्रजेश"],
      ["Ritika", "रितिका"],
      ["Sudesh", "सुदेश"],
      ["Gomti", "गोमती"],
      ["Kamalganj", "कमलगंज"],
      ["Dubey", "दुबे"],
    ])("%s → %s", (roman, hi) => {
      expect(toDevanagari(roman)).toBe(hi);
    });

    it.each([
      ["Sitaram", "सीताराम"],
      ["Chandrapal", "चंद्रपाल"],
      ["Omprakash", "ओमप्रकाश"],
      ["Shivshankar", "शिवशंकर"],
      ["Ramprasad", "रामप्रसाद"],
      ["Rajnagar", "राजनगर"],
    ])("splits run-together names: %s → %s", (roman, hi) => {
      expect(toDevanagari(roman)).toBe(hi);
    });
  });
});

describe("toRoman", () => {
  it.each(PAIRS)("%s ← %s", (roman, hi) => {
    expect(toRoman(hi)).toBe(roman);
  });

  it("deletes the inherent vowel the way Hindi speakers do", () => {
    expect(toRoman("रमेश")).toBe("Ramesh");
    expect(toRoman("कमल")).toBe("Kamal");
    expect(toRoman("सुरेंद्र")).toBe("Surendra");
    expect(toRoman("गोमती")).toBe("Gomti");
    expect(toRoman("हज़रत")).toBe("Hazrat");
    expect(toRoman("रामनगर")).toBe("Ramnagar");
    expect(toRoman("चंद्रमोहन")).toBe("Chandramohan");
  });

  it("works without the nukta", () => {
    expect(toRoman("हजरतगंज")).toBe("Hazratganj");
  });

  it("translates court and bank vocabulary", () => {
    expect(toRoman("भारतीय स्टेट बैंक")).toBe("State Bank of India");
    expect(toRoman("शाखा")).toBe("Branch");
    expect(toRoman("मुख्य न्यायिक मजिस्ट्रेट, लखनऊ")).toBe("Chief Judicial Magistrate, Lucknow");
    expect(toRoman("अपर्याप्त निधि")).toBe("Funds Insufficient");
    expect(toRoman("पंजाब नेशनल बैंक, शाखा हज़रतगंज, लखनऊ")).toBe("Punjab National Bank, Branch Hazratganj, Lucknow");
    expect(toRoman("बैंक ऑफ़ बड़ौदा, शाखा इंदिरा नगर, लखनऊ")).toBe("Bank of Baroda, Branch Indira Nagar, Lucknow");
  });

  it("converts digits and danda, leaves Latin text alone", () => {
    expect(toRoman("प्लॉट ४५, अलीगंज।")).toBe("Plot 45, Aliganj.");
    expect(toRoman("Plot 12")).toBe("Plot 12");
  });
});

describe("searchKey", () => {
  it("folds script, case and honorifics", () => {
    for (const s of ["Gupta", "gupta ji", "गुप्ता", "GUPTA", "Shri Gupta", "श्री गुप्ता जी", "Gupta-ji"]) {
      expect(searchKey(s)).toBe("gupta");
    }
  });

  it("folds common spelling variants", () => {
    expect(searchKey("Sureesh")).toBe(searchKey("Surish"));
    expect(searchKey("Pooja")).toBe(searchKey("Puja"));
    expect(searchKey("Hazratganj")).toBe(searchKey("हज़रतगंज"));
    expect(searchKey("Aggarwal")).toBe(searchKey("Agarwal"));
    expect(searchKey("Dwivedi")).toBe(searchKey("dvivedi"));
    expect(searchKey("Ramesh Gupta")).toBe(searchKey("रमेश गुप्ता"));
    expect(searchKey("Suresh Verma")).toBe(searchKey("सुरेश वर्मा"));
  });

  it("keeps the words of longer text", () => {
    expect(searchKey("Gupta vs Verma, cheque no. 004517")).toBe("gupta vs verma cheque no 004517");
    expect(searchKey("रमेश गुप्ता बनाम सुरेश वर्मा")).toContain("gupta");
  });
});

describe("lexicon helpers", () => {
  it("knows places and their city", () => {
    expect(lookupPlace("Gomti Nagar")?.cityHi).toBe("लखनऊ");
    expect(lookupPlace("हज़रतगंज")?.en).toBe("Hazratganj");
    expect(lookupPlace("Lucknow")?.isCity).toBe(true);
    expect(lookupPlace("Gupta")).toBeNull();
  });

  it("knows names", () => {
    expect(nameKind("Verma")).toBe("surname");
    expect(nameKind("रमेश")).toBe("first");
    expect(nameKind("Mahanagar")).toBeNull();
  });
});
