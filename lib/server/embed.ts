import "server-only";
import path from "node:path";

/**
 * Local multilingual embeddings (multilingual-e5-small, 384 dimensions, about 100 languages
 * including every major Indian one). Runs inside the server process: no API key, and client
 * data never leaves the machine. Until the model is ready, search falls back to keywords.
 */
export const EMBED_MODEL = process.env.EMBED_MODEL || "Xenova/multilingual-e5-small";
export const EMBED_DIM = 384;

type Extractor = (texts: string[], opts: { pooling: "mean"; normalize: boolean }) => Promise<{ tolist(): number[][] }>;

interface EmbedState {
  status: "idle" | "loading" | "ready" | "failed";
  error?: string;
  extractor?: Extractor;
  loading?: Promise<Extractor | null>;
}

declare global {
  var __munshiEmbed: EmbedState | undefined;
}

const state: EmbedState = (globalThis.__munshiEmbed ??= { status: "idle" });

export function embedStatus(): EmbedState["status"] {
  return state.status;
}

export function modelsDir(): string {
  return process.env.MODELS_DIR || path.join(process.cwd(), ".models");
}

async function load(): Promise<Extractor | null> {
  if (state.extractor) return state.extractor;
  if (process.env.EMBEDDINGS === "off") {
    state.status = "failed";
    state.error = "disabled";
    return null;
  }
  state.loading ??= (async () => {
    state.status = "loading";
    try {
      const { pipeline, env } = await import("@huggingface/transformers");
      env.cacheDir = modelsDir();
      const ex = (await pipeline("feature-extraction", EMBED_MODEL, { dtype: "q8" })) as unknown as Extractor;
      state.extractor = ex;
      state.status = "ready";
      return ex;
    } catch (e) {
      state.status = "failed";
      state.error = (e as Error).message;
      console.warn("[munshi] embeddings unavailable, keyword search only:", state.error);
      return null;
    } finally {
      state.loading = undefined;
    }
  })();
  return state.loading;
}

/** Start loading in the background (called at server start). */
export function warmEmbeddings(): void {
  void load();
}

/**
 * Embed texts. e5 models expect a "query: " or "passage: " prefix.
 * Returns null when the model is unavailable.
 */
export async function embed(texts: string[], kind: "query" | "passage"): Promise<number[][] | null> {
  if (!texts.length) return [];
  const ex = await load();
  if (!ex) return null;
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 16) {
    const batch = texts.slice(i, i + 16).map((t) => `${kind}: ${t.slice(0, 1600)}`);
    const res = await ex(batch, { pooling: "mean", normalize: true });
    out.push(...res.tolist());
  }
  return out;
}
