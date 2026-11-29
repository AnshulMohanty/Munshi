import "server-only";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { aiClient, MODEL } from "../ai/client";
import { INTAKE_SYSTEM } from "../ai/prompts";
import { FIELD_KEYS } from "../commands/intent";
import { extractCase } from "../intake/extract";
import { toDevanagari } from "../i18n/translit";
import { FIELDS, type CaseFile, type Facts, type FieldKey, type LangCode, type TranscriptLine } from "../types";
import type { ISODate } from "../law/dates";
import { newCaseId } from "./cases";

const IntakeSchema = z.object({
  facts: z.array(
    z.object({
      field: z.enum(FIELD_KEYS),
      value: z.string(),
      quote: z.string(),
      at: z.string().nullable(),
      confidence: z.enum(["high", "low"]),
    }),
  ),
  clientName: z.string().describe("client's name in Roman script"),
  clientNameHi: z.string().describe("client's name in Devanagari"),
  title: z.string().describe("short case title like 'Gupta vs Verma'"),
});

export interface IntakeResult {
  facts: Partial<Facts>;
  clientName: string;
  clientNameHi: string;
  title: string;
  aliases: string[];
  engine: "ai" | "offline";
}

function emptyFacts(): Facts {
  return Object.fromEntries(FIELDS.map((f) => [f.key, { value: null }])) as Facts;
}

async function aiIntake(lines: TranscriptLine[], asOf: ISODate): Promise<IntakeResult | null> {
  const client = aiClient();
  if (!client) return null;
  try {
    const transcript = lines.map((l) => `[${l.at}] ${l.speaker}: ${l.text}`).join("\n");
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(IntakeSchema) },
      system: [{ type: "text", text: INTAKE_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: JSON.stringify({ asOf, transcript }) }],
    });
    const out = res.parsed_output;
    if (!out) return null;
    const facts: Partial<Facts> = {};
    for (const f of out.facts) {
      facts[f.field as FieldKey] = { value: f.value, confidence: f.confidence, evidence: { quote: f.quote, at: f.at ?? undefined } };
    }
    const words = `${out.clientName} ${out.title}`.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && w !== "vs");
    return {
      facts,
      clientName: out.clientName,
      clientNameHi: out.clientNameHi,
      title: out.title,
      aliases: [...new Set([...words, ...out.clientNameHi.split(/\s+/)])],
      engine: "ai",
    };
  } catch (e) {
    console.warn("[munshi] AI intake failed, using offline extractor:", (e as Error).message);
    return null;
  }
}

/** Facts from a meeting transcript: Claude when a key is set, the offline extractor otherwise. */
export async function intake(lines: TranscriptLine[], asOf: ISODate, meetingTitle?: string): Promise<IntakeResult> {
  const ai = await aiIntake(lines, asOf);
  if (ai) return ai;
  const ex = extractCase(lines, { asOf, meetingTitle });
  return {
    facts: ex.facts,
    clientName: ex.clientName || "New client",
    clientNameHi: ex.clientNameHi || toDevanagari(ex.clientName || "नया मुवक्किल"),
    title: ex.title || `${ex.clientName || "New client"} · cheque bounce`,
    aliases: ex.aliases,
    engine: "offline",
  };
}

/** A new case file from a meeting. Facts wait in `extracted` until the advocate imports them. */
export function caseFromMeeting(
  meeting: { title: string; startedAt?: string | null; language?: string | null; lines: TranscriptLine[]; source: "wispr" | "upload" | "sample" },
  r: IntakeResult,
): CaseFile {
  return {
    id: newCaseId(),
    title: r.title,
    clientName: r.clientName,
    clientNameHi: r.clientNameHi,
    clientPhone: "",
    clientLang: ((meeting.language as LangCode) || "hi-IN") as LangCode,
    aliases: r.aliases,
    stage: "complaint",
    imported: false,
    facts: emptyFacts(),
    extracted: r.facts,
    transcript: meeting.lines,
    meetingTitle: meeting.title,
    meetingWhen: `${meeting.source === "wispr" ? "Wispr Notetaker" : meeting.source === "upload" ? "Uploaded transcript" : "Notetaker sample"}${
      meeting.startedAt ? ` · ${new Date(meeting.startedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""
    }`,
    docs: [],
    hearings: [],
    notes: [],
    source: meeting.source === "sample" ? "demo" : meeting.source,
  };
}
