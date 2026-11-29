import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { aiClient, keyNotSet, MODEL } from "@/lib/ai/client";
import { INTAKE_SYSTEM } from "@/lib/ai/prompts";
import { FIELD_KEYS } from "@/lib/commands/intent";

export const dynamic = "force-dynamic";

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
  questions: z.array(z.object({ field: z.enum(FIELD_KEYS), ask: z.string() })),
  clientName: z.string().describe("client's name in Roman script"),
  clientNameHi: z.string().describe("client's name in Devanagari"),
  title: z.string().describe("short case title like 'Gupta vs Verma'"),
});

export async function POST(req: Request) {
  const client = aiClient();
  if (!client) return keyNotSet("ANTHROPIC_API_KEY");
  const body = await req.json().catch(() => null);
  if (!body?.transcript || typeof body.transcript !== "string") {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  try {
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(IntakeSchema) },
      system: [{ type: "text", text: INTAKE_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: JSON.stringify({ asOf: body.asOf, transcript: body.transcript }) }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) {
      return Response.json({ error: "no_output" }, { status: 422 });
    }
    return Response.json(res.parsed_output);
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown";
    return Response.json({ error: "ai_failed", message }, { status: 502 });
  }
}
