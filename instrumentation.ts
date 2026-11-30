/** Runs once when the server starts: prepare the database and start loading the search model. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { boot } = await import("./lib/server/boot");
    void boot();
  } catch (e) {
    console.warn("[munshi] boot skipped:", (e as Error).message);
  }
}
