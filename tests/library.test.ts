import { describe, expect, it } from "vitest";
import { LIBRARY, chunkText, findSection, libraryChunks } from "@/lib/library";
import { JUDGMENTS } from "@/lib/library/judgments";

const NI_NUMBERS = ["138", "139", "140", "141", "142", "142A", "143", "143A", "144", "145", "146", "147", "148"];

describe("legal library", () => {
  it("has unique ids", () => {
    const ids = LIBRARY.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every item a source URL", () => {
    for (const item of LIBRARY) {
      expect(item.source, item.id).toMatch(/^https:\/\//);
    }
  });

  it("marks every item as verified", () => {
    for (const item of LIBRARY) expect(item.verified, item.id).toBe(true);
  });

  it("contains NI Act sections 138 to 148, including 142A and 143A", () => {
    for (const n of NI_NUMBERS) {
      const s = findSection("NI", n);
      expect(s, `s.${n}`).toBeDefined();
      expect(s!.kind).toBe("section");
      expect(s!.text.startsWith(`${n}.`) || s!.text.startsWith(`[${n}.`), `s.${n} text`).toBe(true);
      expect(s!.hi, `s.${n} hi`).toBeTruthy();
    }
  });

  it("contains BNSS section 223 with a note that it replaces CrPC section 200", () => {
    const s = findSection("BNSS", "223");
    expect(s).toBeDefined();
    expect(s!.text).toContain("Examination of complainant");
    expect(s!.text).toContain("opportunity of being heard");
    expect(s!.notes?.join(" ")).toMatch(/section 200 of the Code of Criminal Procedure/);
  });

  it("finds sections by loose numbers", () => {
    expect(findSection("NI", "143a")?.number).toBe("143A");
    expect(findSection("NI", "१४३क")?.number).toBe("143A");
    expect(findSection("NI", "999")).toBeUndefined();
  });

  it("s.138 text has the thirty-day notice and fifteen-day payment windows", () => {
    const s = findSection("NI", "138")!;
    expect(s.text).toContain("thirty days");
    expect(s.text).toContain("fifteen days");
    expect(s.text).toContain("“debt or other liability” means a legally enforceable debt or other liability");
    expect(s.text).toContain("by giving a notice, in writing,");
  });

  it("s.142 mentions the one-month limitation", () => {
    expect(findSection("NI", "142")!.text).toContain("one month");
  });

  it("has 10 to 14 judgments with names, years, summaries and sources", () => {
    expect(JUDGMENTS.length).toBeGreaterThanOrEqual(10);
    expect(JUDGMENTS.length).toBeLessThanOrEqual(14);
    for (const j of JUDGMENTS) {
      expect(j.name.length).toBeGreaterThan(5);
      expect(j.year).toBeGreaterThan(2000);
      expect(Number(j.decided.slice(0, 4))).toBe(j.year);
      expect(j.summary.length).toBeGreaterThan(100);
      expect(j.hiSummary).toMatch(/[ऀ-ॿ]/);
      expect(j.source).toMatch(/^https:\/\/indiankanoon\.org\/doc\/\d+\/$/);
    }
  });

  it("chunks are at most 1000 characters, with unique ids, in both languages", () => {
    const chunks = libraryChunks();
    expect(chunks.length).toBeGreaterThan(LIBRARY.length);
    for (const c of chunks) {
      expect(c.text.length, c.id).toBeLessThanOrEqual(1000);
      expect(c.text.trim().length, c.id).toBeGreaterThan(0);
    }
    expect(new Set(chunks.map((c) => c.id)).size).toBe(chunks.length);
    for (const item of LIBRARY) {
      expect(chunks.some((c) => c.itemId === item.id && c.lang === "en"), item.id).toBe(true);
      expect(chunks.some((c) => c.itemId === item.id && c.lang === "hi"), item.id).toBe(true);
    }
  });

  it("chunking keeps every word of the text", () => {
    for (const item of LIBRARY) {
      const words = (t: string) => t.split(/\s+/).filter(Boolean).join(" ");
      expect(words(chunkText(item.text).join(" ")), item.id).toBe(words(item.text));
    }
  });

  it("splits a long paragraph at clause boundaries", () => {
    const clause = "the drawer of such cheque fails to make the payment of the said amount of money; ";
    const long = clause.repeat(30);
    const parts = chunkText(long, 300);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) {
      expect(p.length).toBeLessThanOrEqual(300);
      expect(p.endsWith(";")).toBe(true);
    }
  });
});
