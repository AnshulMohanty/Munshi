import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { aiClient, keyNotSet, MODEL } from "@/lib/ai/client";
import { COMMAND_SYSTEM } from "@/lib/ai/prompts";
import { IntentSchema } from "@/lib/commands/intent";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const client = aiClient();
  if (!client) return keyNotSet("ANTHROPIC_API_KEY");

  const body = await req.json().catch(() => null);
  if (!body?.text) return Response.json({ error: "bad_request" }, { status: 400 });

  try {
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(IntentSchema) },
      system: [{ type: "text", text: COMMAND_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            utterance: body.text,
            asOf: body.asOf,
            pending: body.pending ?? null,
            activeCase: body.activeCase ?? null,
            cases: body.cases ?? [],
          }),
        },
      ],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) {
      return Response.json({ error: "no_intent" }, { status: 422 });
    }
    return Response.json({ intent: res.parsed_output });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown";
    return Response.json({ error: "ai_failed", message }, { status: 502 });
  }
}
