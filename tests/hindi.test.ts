import { describe, expect, it } from "vitest";
import { amountToHindiWords, formatINR, numberToHindiWords, parseSpokenAmount } from "@/lib/law/hindi";
import { findDates, resolveDate } from "@/lib/law/spoken";
import { guardText, scanCitations } from "@/lib/law/sections";

describe("amounts in words", () => {
  it.each([
    [350000, "तीन लाख पचास हज़ार"],
    [375000, "तीन लाख पचहत्तर हज़ार"],
    [92500, "बानवे हज़ार पाँच सौ"],
    [12500000, "एक करोड़ पच्चीस लाख"],
    [101, "एक सौ एक"],
  ])("%i → %s", (n, w) => {
    expect(numberToHindiWords(n)).toBe(w);
  });
  it("adds the legal suffix", () => {
    expect(amountToHindiWords(350000)).toBe("तीन लाख पचास हज़ार रुपये मात्र");
  });
  it("uses Indian grouping", () => {
    expect(formatINR(350000)).toBe("3,50,000");
    expect(formatINR(12500000)).toBe("1,25,00,000");
    expect(formatINR(999)).toBe("999");
  });
});

describe("spoken amounts", () => {
  it.each([
    ["amount 3 lakh 75 hazaar karo", 375000],
    ["saadhe teen lakh udhaar liye", 350000],
    ["dedh lakh", 150000],
    ["रकम तीन लाख पचास हज़ार", 350000],
    ["₹3,50,000 ka cheque", 350000],
    ["3.5 lakh", 350000],
    ["do lakh aur pachas hazaar", 250000],
  ])("%s → %i", (text, n) => {
    expect(parseSpokenAmount(text)).toBe(n);
  });
  it("does not read 'bana do' as a number", () => {
    expect(parseSpokenAmount("complaint bana do")).toBeNull();
  });
});

describe("spoken dates", () => {
  const asOf = "2026-12-07";
  it("14 October resolves to the most recent past October", () => {
    const [m] = findDates("notice 14 October ko bheja tha");
    expect(resolveDate(m, { asOf, prefer: "past" })).toBe("2026-10-14");
  });
  it("14 January for a hearing resolves to next year", () => {
    const [m] = findDates("agli tareekh 14 January");
    expect(resolveDate(m, { asOf, prefer: "future" })).toBe("2027-01-14");
  });
  it("Hindi number word for the day", () => {
    const [m] = findDates("chaudah October");
    expect(resolveDate(m, { asOf, prefer: "past" })).toBe("2026-10-14");
  });
  it("day-only borrows the month from a related date", () => {
    const [m] = findDates("serve 18 ko hua");
    expect(resolveDate(m, { asOf, prefer: "past", ref: "2026-10-14" })).toBe("2026-10-18");
  });
  it("relative dates", () => {
    const [kal] = findDates("kal peshi hai");
    expect(resolveDate(kal, { asOf, prefer: "future" })).toBe("2026-12-08");
    const [mon] = findDates("agle somvaar");
    expect(resolveDate(mon, { asOf, prefer: "future" })).toBe("2026-12-14");
  });
  it("Devanagari month names", () => {
    const [m] = findDates("दिनांक 14 अक्टूबर 2026");
    expect(resolveDate(m, { asOf, prefer: "past" })).toBe("2026-10-14");
  });
});

describe("citation guard", () => {
  it("allows whitelisted sections", () => {
    expect(guardText("धारा 138 सहपठित धारा 142 एवं धारा 143क").ok).toBe(true);
  });
  it("flags anything else", () => {
    const r = guardText("अभियुक्त ने धारा 420 के अंतर्गत अपराध किया");
    expect(r.ok).toBe(false);
    expect(r.bad[0].number).toBe("420");
  });
  it("reads Devanagari digits", () => {
    expect(scanCitations("धारा १३८")[0].allowed).toBe(true);
  });
});
