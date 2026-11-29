"use client";
import { useCallback, useEffect, useState } from "react";
import { useMunshi } from "../store";
import { sampleMeetings } from "../seed/meetings";
import { extractCase } from "../intake/extract";
import { FIELDS, type CaseFile, type Facts, type LangCode, type TranscriptLine } from "../types";

export interface MeetingItem {
  id: string;
  source: string;
  title: string | null;
  startedAt: string | null;
  durationSec: number | null;
  language: string | null;
  participants: string[] | null;
  lineCount: number;
  preview: string;
  caseId: string | null;
}

const localImported = new Map<string, string>();

function localMeetings(): MeetingItem[] {
  return sampleMeetings().map((m) => ({
    id: m.id,
    source: m.source,
    title: m.title,
    startedAt: m.startedAt,
    durationSec: m.durationSec,
    language: m.language,
    participants: m.participants,
    lineCount: m.lines.length,
    preview: m.lines.slice(0, 3).map((l) => l.text).join(" ").slice(0, 220),
    caseId: localImported.get(m.id) ?? null,
  }));
}

/** Stored meetings: samples, uploads and Wispr meetings already pulled in. */
export function useMeetings() {
  const mode = useMunshi((s) => s.mode);
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    if (mode === "local") {
      setMeetings(localMeetings());
      setLoading(false);
      return;
    }
    try {
      const r = await fetch("/api/meetings", { cache: "no-store" });
      const d = await r.json();
      setMeetings(d.meetings ?? []);
    } catch {
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  }, [mode]);
  useEffect(() => {
    let alive = true;
    const load = mode === "local" ? Promise.resolve(localMeetings()) : fetch("/api/meetings", { cache: "no-store" }).then((r) => r.json()).then((d) => (d.meetings ?? []) as MeetingItem[]).catch(() => [] as MeetingItem[]);
    void load.then((m) => {
      if (!alive) return;
      setMeetings(m);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [mode]);
  return { meetings, loading, reload };
}

function emptyFacts(): Facts {
  return Object.fromEntries(FIELDS.map((f) => [f.key, { value: null }])) as Facts;
}

/** A case built in the browser from a transcript (browser-only mode). */
export function localCaseFromLines(title: string, lines: TranscriptLine[], language: string | null, asOf: string): CaseFile {
  const ex = extractCase(lines, { asOf, meetingTitle: title });
  return {
    id: `c-${Math.random().toString(36).slice(2, 10)}`,
    title: ex.title || title,
    clientName: ex.clientName || "New client",
    clientNameHi: ex.clientNameHi || "नया मुवक्किल",
    clientPhone: "",
    clientLang: ((language as LangCode) || "hi-IN") as LangCode,
    aliases: ex.aliases,
    stage: "complaint",
    imported: false,
    facts: emptyFacts(),
    extracted: ex.facts,
    transcript: lines,
    meetingTitle: title,
    meetingWhen: "Notetaker sample",
    docs: [],
    hearings: [],
    notes: [],
    source: "demo",
  };
}

/** Turn a meeting into a case; returns the new case id. */
export async function importMeeting(meetingId: string, opts: { wispr?: boolean } = {}): Promise<string | null> {
  const s = useMunshi.getState();
  if (s.mode === "local") {
    const m = sampleMeetings().find((x) => x.id === meetingId);
    if (!m) return null;
    const c = localCaseFromLines(m.title, m.lines, m.language, s.asOf);
    localImported.set(m.id, c.id);
    s.addCase(c, false);
    return c.id;
  }
  const r = await fetch("/api/meetings/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(opts.wispr ? { wisprId: meetingId } : { meetingId }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message ?? d.error ?? "import failed");
  if (d.case) s.addCase(d.case as CaseFile, false);
  else if (d.caseId) {
    const cr = await fetch(`/api/cases/${d.caseId}`);
    const cd = await cr.json();
    if (cd.case) s.addCase(cd.case, false);
  }
  return d.caseId ?? null;
}
