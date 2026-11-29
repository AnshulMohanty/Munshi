"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Munshi's own microphone, a backup to Wispr Flow.
 *  - With a Sarvam key: record in the browser, transcribe with Saaras (22 languages + English).
 *  - Without a key: the browser's speech recognition (Chrome/Edge), live interim text.
 */

type Engine = "sarvam" | "browser" | "none";
export type MicState = "idle" | "listening" | "working" | "error";

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function browserRec(): (new () => SpeechRec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useMic(opts: { sarvam: boolean; lang: string; onInterim: (t: string) => void; onFinal: (t: string) => void; onError: (msg: string) => void }) {
  const [state, setState] = useState<MicState>("idle");
  const [level, setLevel] = useState(0);
  const rec = useRef<SpeechRec | null>(null);
  const media = useRef<{ recorder: MediaRecorder; stream: MediaStream; chunks: Blob[]; ctx: AudioContext; raf: number } | null>(null);
  const finalText = useRef("");
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  });

  const engine: Engine = opts.sarvam ? "sarvam" : browserRec() ? "browser" : "none";

  const stopMeter = () => {
    const m = media.current;
    if (!m) return;
    cancelAnimationFrame(m.raf);
    m.stream.getTracks().forEach((t) => t.stop());
    void m.ctx.close().catch(() => {});
    setLevel(0);
  };

  const start = useCallback(async () => {
    if (state === "listening" || state === "working") return;
    finalText.current = "";
    if (engine === "browser") {
      const R = browserRec()!;
      const r = new R();
      r.lang = optsRef.current.lang;
      r.interimResults = true;
      r.continuous = true;
      r.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) finalText.current += res[0].transcript + " ";
          else interim += res[0].transcript;
        }
        optsRef.current.onInterim((finalText.current + interim).trim());
      };
      r.onerror = (e) => {
        if (e.error !== "no-speech" && e.error !== "aborted") optsRef.current.onError(e.error === "not-allowed" ? "Microphone permission was denied." : `Mic: ${e.error}`);
      };
      r.onend = () => {
        setState("idle");
        const t = finalText.current.trim();
        if (t) optsRef.current.onFinal(t);
      };
      rec.current = r;
      try {
        r.start();
        setState("listening");
      } catch {
        setState("idle");
      }
      return;
    }
    if (engine === "sarvam") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
        const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        const ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const meter = () => {
          an.getByteTimeDomainData(buf);
          let peak = 0;
          for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
          setLevel(peak / 128);
          if (media.current) media.current.raf = requestAnimationFrame(meter);
        };
        media.current = { recorder, stream, chunks, ctx, raf: requestAnimationFrame(meter) };
        recorder.onstop = async () => {
          stopMeter();
          const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          media.current = null;
          if (blob.size < 1500) {
            setState("idle");
            return;
          }
          setState("working");
          try {
            const form = new FormData();
            form.append("audio", blob, "clip.webm");
            const res = await fetch("/api/stt", { method: "POST", body: form });
            const d = await res.json();
            if (!res.ok) throw new Error(d.error ?? "stt failed");
            const t = String(d.transcript ?? "").trim();
            if (t) optsRef.current.onFinal(t);
            else optsRef.current.onError("Kuch sunai nahi diya. Dobara boliye.");
          } catch (e) {
            optsRef.current.onError(`Speech-to-text failed: ${(e as Error).message}`);
          } finally {
            setState("idle");
          }
        };
        recorder.start(250);
        setState("listening");
        // the synchronous API takes up to 30 seconds
        setTimeout(() => media.current?.recorder === recorder && recorder.state === "recording" && recorder.stop(), 28_000);
      } catch {
        optsRef.current.onError("Microphone permission was denied.");
        setState("idle");
      }
      return;
    }
    optsRef.current.onError("This browser has no speech recognition. Use Wispr Flow (hold fn), or Chrome.");
  }, [engine, state]);

  const stop = useCallback(() => {
    if (rec.current) {
      try {
        rec.current.stop();
      } catch {}
      rec.current = null;
    }
    if (media.current?.recorder.state === "recording") media.current.recorder.stop();
  }, []);

  useEffect(
    () => () => {
      rec.current?.abort();
      stopMeter();
    },
    [],
  );

  return { state, level, engine, start, stop };
}
