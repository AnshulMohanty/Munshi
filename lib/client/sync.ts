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

  // pull: pick up changes made elsewhere (WhatsApp voice notes, another tab) every few seconds
  let since: string | null = null;
  const localEdit = new Map<string, number>();
  const unsubEdits = useMunshi.subscribe((s, prev) => {
    if (s.cases === prev.cases) return;
    const before = new Map(prev.cases.map((c) => [c.id, c]));
    for (const c of s.cases) if (before.get(c.id) !== c) localEdit.set(c.id, Date.now());
  });
  const pull = async () => {
    const s = useMunshi.getState();
    if (s.mode !== "remote" || !s.ready || document.visibilityState !== "visible") return;
    try {
      const r = await fetch(`/api/cases/changes${since ? `?since=${encodeURIComponent(since)}` : ""}`, { cache: "no-store" });
      if (!r.ok) return;
      const d = (await r.json()) as { now: string; cases: CaseFile[] };
      since = d.now;
      if (!d.cases.length) return;
      const fresh = d.cases.filter((c) => Date.now() - (localEdit.get(c.id) ?? 0) > 4000);
      if (!fresh.length) return;
      useMunshi.setState((st) => {
        const byId = new Map(fresh.map((c) => [c.id, c]));
        const known = new Set(st.cases.map((c) => c.id));
        return { cases: [...st.cases.map((c) => byId.get(c.id) ?? c), ...fresh.filter((c) => !known.has(c.id))] };
      });
      // these came from the server; don't push them straight back
      for (const c of fresh) {
        const t = timers.get(c.id);
        if (t) clearTimeout(t);
        timers.delete(c.id);
      }
    } catch {
      // offline for a moment; try again on the next tick
    }
  };
  const poll = setInterval(() => void pull(), 5000);
  void pull();
  window.addEventListener("pagehide", flush);
  return () => {
    unsub();
    unsubEdits();
    clearInterval(poll);
    window.removeEventListener("pagehide", flush);
  };
}
