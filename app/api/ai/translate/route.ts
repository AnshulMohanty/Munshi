import { aiClient, keyNotSet, MODEL } from "@/lib/ai/client";
import { LANG_LABEL, type LangCode } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Translate a client update into any of the 22 scheduled languages (used where no offline template exists). */
export async function POST(req: Request) {
  const client = aiClient();
  if (!client) return keyNotSet("ANTHROPIC_API_KEY");
  const body = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.slice(0, 2000) : "";
  const lang = body?.lang as LangCode;
  if (!text || !LANG_LABEL[lang]) return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 1500,
      output_config: { effort: "low" },
      system:
        "Translate the WhatsApp message from an Indian advocate's office to their client. Keep it warm, polite and simple, in the everyday register of the target language and its usual script. Keep names, dates, times and amounts exact. Output only the translated message.",
      messages: [{ role: "user", content: `Target language: ${LANG_LABEL[lang]} (${lang}).\n\n${text}` }],
    });
    const out = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    return Response.json({ text: out, lang });
  } catch (e) {
    return Response.json({ error: "ai_failed", message: (e as Error).message }, { status: 502 });
  }
}
