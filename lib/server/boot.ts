import "server-only";
import { dbAvailable } from "./db";
import { ensureSchema } from "./migrate";
import { ensureLibraryIndexed, kickEmbedder } from "./indexer";
import { warmEmbeddings } from "./embed";

/** Best effort: without a database the app still runs in browser-only mode. */
export async function boot(): Promise<void> {
  try {
    if (!(await dbAvailable())) {
      console.warn("[munshi] database not reachable; running in browser-only mode");
      return;
    }
    await ensureSchema();
    warmEmbeddings();
    await ensureLibraryIndexed();
    kickEmbedder();
  } catch (e) {
    console.warn("[munshi] boot:", (e as Error).message);
  }
}
