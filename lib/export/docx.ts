/**
 * Court-format Word export. Word does the Devanagari shaping itself, so the file
 * opens correctly on court-complex computers (Mangal is standard on Windows).
 */
import { AlignmentType, Document, Packer, Paragraph, TextRun } from "docx";
import type { ISODate } from "../law/dates";
import { renderFor } from "../derive";
import { segText, type Para, type Seg } from "../templates";
import type { CaseFile, DocKind } from "../types";

const FONT = { ascii: "Mangal", hAnsi: "Mangal", cs: "Mangal", eastAsia: "Mangal" };
const BODY = 26; // half-points = 13pt
const LINE = 360; // 1.5 line spacing

function runs(segs: Seg[] | string[], opts: { bold?: boolean; underline?: boolean; size?: number } = {}): TextRun[] {
  const text = (segs as Seg[]).map(segText).join("");
  const lines = text.split("\n");
  return lines.map(
    (line, i) =>
      new TextRun({
        text: line,
        break: i > 0 ? 1 : undefined,
        bold: opts.bold,
        boldComplexScript: opts.bold,
        underline: opts.underline ? {} : undefined,
        font: FONT,
        size: opts.size ?? BODY,
        sizeComplexScript: opts.size ?? BODY,
      }),
  );
}

function para(p: Para): Paragraph[] {
  const spacing = { line: LINE, after: 160 };
  switch (p.kind) {
    case "court":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing, children: runs(p.segs, { bold: true, size: 30 }) })];
    case "caseno":
    case "versus":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing, children: runs(p.segs, { bold: p.kind === "versus" }) })];
    case "party":
      return [
        new Paragraph({ spacing: { line: LINE, after: 0 }, children: runs(p.segs) }),
        ...(p.right ?? []).map((line) => new Paragraph({ alignment: AlignmentType.RIGHT, spacing, children: runs(line, { bold: true }) })),
      ];
    case "title":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: LINE, before: 200, after: 240 }, children: runs(p.segs, { bold: true, underline: true }) })];
    case "head":
      return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: LINE, before: 240, after: 120 }, children: runs(p.segs, { bold: true, underline: true }) })];
    case "body":
      return [
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing,
          indent: { left: 567, hanging: 567 },
          children: [new TextRun({ text: `${p.n}.\t`, font: FONT, size: BODY, sizeComplexScript: BODY }), ...runs(p.segs)],
        }),
      ];
    case "sign":
      return [
        new Paragraph({ spacing: { line: LINE, before: 240, after: 0 }, children: runs(p.segs) }),
        ...(p.right ?? []).map((line, i) =>
          new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { line: 300, after: 0 }, children: runs(line, { bold: i === 0 }) }),
        ),
        new Paragraph({ children: [] }),
      ];
    case "annex":
      return [new Paragraph({ spacing, indent: { left: 360 }, children: runs(p.segs) })];
    default:
      return [new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing, children: runs(p.segs) })];
  }
}

export async function buildDocx(c: CaseFile, kind: DocKind, asOf: ISODate): Promise<Blob> {
  const doc = renderFor(c, kind, asOf);
  const file = new Document({
    creator: "Munshi",
    title: `${doc.title} — ${c.title}`,
    styles: { default: { document: { run: { font: FONT, size: BODY } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 1440, bottom: 1440, left: 2016, right: 1152 }, // wider binding margin on the left
          },
        },
        children: doc.paras.flatMap(para),
      },
    ],
  });
  return Packer.toBlob(file);
}

export async function downloadDocx(c: CaseFile, kind: DocKind, asOf: ISODate) {
  const blob = await buildDocx(c, kind, asOf);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${c.title.replace(/[^A-Za-z0-9]+/g, "-")}-${kind}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
