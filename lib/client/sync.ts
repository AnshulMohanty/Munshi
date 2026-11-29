"use client";
import { useMunshi } from "../store";
import type { CaseFile } from "../types";

/**
 * Write-behind sync: whenever a case object changes in the store, PUT it to the server
 * shortly after. The store stays instant; Postgres catches up within a second.
 */
export function startSync(): () => void {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const push = (id: string) => {
    const s = useMunshi.getState();
    if (s.mode !== "remote") return;
    const c = s.cases.find((x) => x.id === id);
    if (!c) return;
    void fetch(`/api/cases/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ case: c, via: "app" }),
      keepalive: true,
    }).catch(() => {});
  };
  const unsub = useMunshi.subscribe((s, prev) => {
    if (s.mode !== "remote" || !s.ready || !prev.ready || s.cases === prev.cases) return;
    // a fresh load from the server is not a change to push back
    if (s.user?.id !== prev.user?.id || Math.abs(s.cases.length - prev.cases.length) > 1) return;
    const before = new Map<string, CaseFile>(prev.cases.map((c) => [c.id, c]));
    for (const c of s.cases) {
      if (before.get(c.id) === c) continue;
      const t = timers.get(c.id);
      if (t) clearTimeout(t);
      timers.set(c.id, setTimeout(() => push(c.id), 700));
    }
  });
  const flush = () => timers.forEach((t, id) => (clearTimeout(t), push(id)));
  window.addEventListener("pagehide", flush);
  return () => {
    unsub();
    window.removeEventListener("pagehide", flush);
  };
}
