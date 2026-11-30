/**
 * Court-format Word export. Word does the Devanagari shaping itself, so the file
 * opens correctly on court-complex computers (Mangal is standard on Windows).
 * English documents use Times New Roman, the usual face for English pleadings.
 */
import { AlignmentType, Document, Packer, Paragraph, TextRun } from "docx";
import type { ISODate } from "../law/dates";
import { renderFor } from "../derive";
import { segText, type Para, type Seg } from "../templates";
import type { CaseFile, DocKind, DocLang } from "../types";

interface Face {
  font: { ascii: string; hAnsi: string; cs: string; eastAsia: string };
  body: number; // half-points
  heading: number;
}

function face(name: string, body: number, heading: number): Face {
  return { font: { ascii: name, hAnsi: name, cs: name, eastAsia: name }, body, heading };
}

const FACES: Record<DocLang, Face> = {
  hi: face("Mangal", 26, 30), // 13pt body
  en: face("Times New Roman", 24, 28), // 12pt body
};

const LINE = 360; // 1.5 line spacing

function runs(f: Face, segs: Seg[] | string[], opts: { bold?: boolean; underline?: boolean; size?: number } = {}): TextRun[] {
  const text = (segs as Seg[]).map(segText).join("");
  const lines = text.split("\n");
  const size = opts.size ?? f.body;
  return lines.map(
    (line, i) =>
      new TextRun({
        text: line,
        break: i > 0 ? 1 : undefined,
        bold: opts.bold,
        boldComplexScript: opts.bold,
        underline: opts.underline ? {} : undefined,
        font: f.font,
        size,
        sizeComplexScript: size,
      }),
  );
}

function para(f: Face, p: Para): Paragraph[] {
  const spacing = { line: LINE, after: 160 };
  switch (p.kind) {
    case "court":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing, children: runs(f, p.segs, { bold: true, size: f.heading }) })];
    case "caseno":
    case "versus":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing, children: runs(f, p.segs, { bold: p.kind === "versus" }) })];
    case "party":
      return [
        new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: LINE, after: 0 }, children: runs(f, p.segs) }),
        ...(p.right ?? []).map((line) => new Paragraph({ alignment: AlignmentType.RIGHT, spacing, children: runs(f, line, { bold: true }) })),
      ];
    case "title":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: LINE, before: 200, after: 240 }, children: runs(f, p.segs, { bold: true, underline: true }) })];
    case "head":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: LINE, before: 240, after: 120 }, children: runs(f, p.segs, { bold: true, underline: true }) })];
    case "body":
      return [
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing,
          indent: { left: 567, hanging: 567 },
          children: [new TextRun({ text: `${p.n}.\t`, font: f.font, size: f.body, sizeComplexScript: f.body }), ...runs(f, p.segs)],
        }),
      ];
    case "sign":
      return [
        new Paragraph({ spacing: { line: LINE, before: 240, after: 0 }, children: runs(f, p.segs) }),
        ...(p.right ?? []).map((line, i) =>
          new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { line: 300, after: 0 }, children: runs(f, line, { bold: i === 0 }) }),
        ),
        new Paragraph({ children: [] }),
      ];
    case "annex":
      return [new Paragraph({ spacing, indent: { left: 360 }, children: runs(f, p.segs) })];
    default:
      return [new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing, children: runs(f, p.segs) })];
  }
}

/** Builds the .docx; the language defaults to the case's drafting language, else Hindi. */
export async function buildDocx(c: CaseFile, kind: DocKind, asOf: ISODate, lang: DocLang = c.docLang ?? "hi"): Promise<Blob> {
  const doc = renderFor({ ...c, docLang: lang }, kind, asOf);
  const f = FACES[lang];
  const file = new Document({
    creator: "Munshi",
    title: `${doc.title} — ${c.title}`,
    styles: { default: { document: { run: { font: f.font, size: f.body } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 1440, bottom: 1440, left: 2016, right: 1152 }, // wider binding margin on the left
          },
        },
        children: doc.paras.flatMap((p) => para(f, p)),
      },
    ],
  });
  return Packer.toBlob(file);
}

export async function downloadDocx(c: CaseFile, kind: DocKind, asOf: ISODate, lang: DocLang = c.docLang ?? "hi") {
  const blob = await buildDocx(c, kind, asOf, lang);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${c.title.replace(/[^A-Za-z0-9]+/g, "-")}-${kind}${lang === "en" ? "-en" : ""}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
