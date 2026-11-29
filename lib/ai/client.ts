import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-opus-5-5";

/** The app must run with no keys at all, so the client is created lazily and only when a key exists. */
let client: Anthropic | null = null;

export function hasAI(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

export function aiClient(): Anthropic | null {
  if (!hasAI()) return null;
  client ??= new Anthropic();
  return client;
}

export function keyNotSet(name: string) {
  return Response.json(
    { error: "key_not_set", message: `${name} is not set. Add it to .env to enable this feature.` },
    { status: 503 },
  );
}
