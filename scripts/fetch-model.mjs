// Bake the local search model into the image so search works offline from the first request.
// If the download fails, the build still succeeds: Munshi falls back to keyword search and retries at runtime.
import { pipeline, env } from "@huggingface/transformers";

env.cacheDir = process.env.MODELS_DIR || new URL("../.models", import.meta.url).pathname;
const model = process.env.EMBED_MODEL || "Xenova/multilingual-e5-small";
try {
  const ex = await pipeline("feature-extraction", model, { dtype: "q8" });
  const out = await ex(["query: cheque bounce"], { pooling: "mean", normalize: true });
  console.log(`search model ready: ${model} (${out.dims.join("x")}) in ${env.cacheDir}`);
} catch (e) {
  console.warn(`search model not downloaded (${e.message}); keyword search will be used until it can be fetched`);
}
