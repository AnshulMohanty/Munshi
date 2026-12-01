"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CircleDashed, Copy, Keyboard, LogOut, Send } from "lucide-react";
import { useMunshi } from "@/lib/store";
import { fetchStatus, modeOf, useServiceStatus } from "@/lib/client/status";
import { cx } from "@/components/ui/bits";
import { SelfHostSteps } from "../SelfHost";

function Row({ on, name, env, adds, without }: { on: boolean; name: string; env: string; adds: string; without: string }) {
  return (
    <li className="grid gap-2 py-3.5 sm:grid-cols-[190px_1fr_auto] sm:items-center">
      <div className="flex items-center gap-2.5">
        <span className={cx("size-2 rounded-full", on ? "bg-brass shadow-[0_0_8px_#d6ad62]" : "bg-white/20")} />
        <span className="text-[14px] text-fg">{name}</span>
      </div>
      <div className="text-[13px] leading-snug">
        <p className="text-fg-2">{on ? adds : without}</p>
        <p className="mt-0.5 font-mono text-[11px] text-fg-3">{env}</p>
      </div>
      <span className={cx("justify-self-start rounded-full border px-2.5 py-0.5 text-[11px] sm:justify-self-end", on ? "border-brass/40 text-brass" : "border-white/10 text-fg-3")}>{on ? "Live" : "Not set"}</span>
    </li>
  );
}

/** Proves Wispr Flow can type into this page — and says what to fix when it can't. */
function FlowCheck() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "waiting" | "ok">("idle");
  const [slow, setSlow] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    if (state !== "waiting") return;
    const t = setTimeout(() => setSlow(true), 9000);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <section className="slab rounded-2xl p-5">
      <p className="eyebrow">Voice input</p>
      <h2 className="mt-1 font-display text-[24px] text-fg">Check Wispr Flow</h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">
        Click the box, hold <kbd className="rounded border border-white/20 px-1 font-mono text-[11px]">fn</kbd> and say “Munshi, testing”. A web page can&apos;t see the fn key itself
        — macOS keeps it — so this checks that Flow&apos;s text arrives.
      </p>
      <textarea
        value={value}
        onFocus={() => state === "idle" && setState("waiting")}
        onChange={(e) => {
          const grew = e.target.value.length - value.length;
          setValue(e.target.value);
          if (grew >= 4 || (e.nativeEvent as InputEvent).inputType === "insertFromPaste") {
            last.current = Date.now();
            setState("ok");
          }
        }}
        rows={2}
        placeholder="Hold fn and speak here…"
        className={cx(
          "mt-4 w-full resize-none rounded-xl border bg-black/25 p-3 text-[15px] text-fg outline-none placeholder:text-fg-3",
          state === "ok" ? "border-jade/50" : "border-white/10 focus:border-brass/50",
        )}
      />
      {state === "ok" ? (
        <p className="mt-2 flex items-center gap-2 text-[13px] text-jade">
          <CheckCircle2 className="size-4" /> Flow is reaching Munshi. The command bar works the same way, from anywhere on the page.
        </p>
      ) : state === "waiting" ? (
        <p className="mt-2 flex items-center gap-2 text-[13px] text-fg-3">
          <CircleDashed className="size-4 animate-spin" /> Listening for Flow…
        </p>
      ) : null}
      {(slow && state !== "ok") && (
        <ul className="mt-3 space-y-1.5 rounded-xl border border-saffron/25 bg-saffron/[0.06] p-3.5 text-[12.5px] leading-relaxed text-fg-2">
          <li>1. Is Wispr Flow running? Its icon should be in the macOS menu bar.</li>
          <li>2. In Flow&apos;s settings, check which key starts dictation — it may not be fn on your Mac.</li>
          <li>
            3. macOS Settings → Keyboard → <span className="text-fg">“Press 🌐 key to”</span> should be <span className="text-fg">Do Nothing</span> (not Emoji or Dictation).
          </li>
          <li>4. System Settings → Privacy &amp; Security → Accessibility: allow Wispr Flow.</li>
          <li>5. Still stuck? Use Munshi&apos;s own mic: hold Space in the empty command bar, or click the mic.</li>
        </ul>
      )}
    </section>
  );
}

export function Settings() {
  const status = useServiceStatus();
  const mode = modeOf(status);
  const user = useMunshi((s) => s.user);
  const storeMode = useMunshi((s) => s.mode);
  const [me, setMe] = useState<{ prefs?: { whatsappAdvocate?: string | null; demoClientPhone?: string | null } } | null>(null);
  const [advNo, setAdvNo] = useState("");
  const [testNo, setTestNo] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [test, setTest] = useState<{ ok: boolean; text: string } | null>(null);
  const [origin] = useState(() => (typeof window !== "undefined" ? window.location.origin : ""));

  useEffect(() => {
    void fetchStatus(true);
    if (storeMode !== "remote") return;
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setMe(d);
        setAdvNo(d.prefs?.whatsappAdvocate ?? "");
        setTestNo(d.prefs?.demoClientPhone ?? "");
      })
      .catch(() => {});
  }, [storeMode]);

  const savePrefs = async () => {
    const digits = (s: string) => s.replace(/\D/g, "").replace(/^0+/, "");
    const norm = (s: string) => (s.trim() ? (digits(s).length === 10 ? `91${digits(s)}` : digits(s)) : null);
    const r = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ whatsappAdvocate: norm(advNo), demoClientPhone: norm(testNo) }),
    });
    setSaved(r.ok ? "Saved." : "Could not save.");
    setTimeout(() => setSaved(null), 2500);
  };

  const sendTest = async () => {
    setTest(null);
    const r = await fetch("/api/whatsapp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ test: true, to: testNo || advNo, text: "नमस्ते! यह Munshi से एक परीक्षण संदेश है। अगली पेशी की सूचना इसी तरह आएगी।", lang: "hi-IN" }),
    });
    const d = await r.json().catch(() => ({}));
    setTest(d.ok ? { ok: true, text: `Sent to +${d.to}${d.voice ? " with a voice note" : ""}.` } : { ok: false, text: `${d.message ?? d.error ?? "Failed"}${d.hint ? ` — ${d.hint}` : ""}` });
  };

  const webhook = `${origin}/api/whatsapp/webhook`;

  return (
    <div className="mx-auto max-w-[980px] px-4 pb-32 pt-8 sm:px-8">
      <h1 className="font-display text-[clamp(32px,3.6vw,48px)] leading-none text-fg">Settings</h1>

      <section className="mt-7 slab rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">This Munshi</p>
            <h2 className="mt-1 font-display text-[24px] text-fg">{mode === "ai" ? "AI mode" : "Offline mode"}</h2>
            <p className="mt-1 max-w-[560px] text-[13.5px] text-fg-3">
              Law, deadlines and documents always come from code. Keys only change how Munshi listens, speaks and delivers. Add them to <span className="font-mono text-fg-2">.env</span> and restart — no rebuild.
            </p>
          </div>
          <Link href="/how-it-works#modes" className="text-[13px] text-brass hover:text-brass-2">
            How the modes work →
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-white/[0.06]">
          <Row on={!!status?.ai} name="Claude" env="ANTHROPIC_API_KEY" adds="Understands any phrasing in any Indian language; reads any meeting; written answers in Ask." without="Built-in parser for Hindi, Hinglish and English commands; rule-based meeting reader." />
          <Row on={!!status?.tts} name="Sarvam" env="SARVAM_API_KEY" adds="Natural voices in 11 languages; speech-to-text in 22 for Munshi's mic and WhatsApp voice notes." without="Your browser's voice; Chrome speech recognition for the mic." />
          <Row on={!!status?.whatsapp} name="WhatsApp" env="WHATSAPP_TOKEN · WHATSAPP_PHONE_NUMBER_ID" adds="Real client updates and voice notes; talk to Munshi by WhatsApp." without="Client updates play on the on-screen phone." />
          <Row on={!!status?.db} name="Database" env="DATABASE_URL (set by docker compose)" adds="Accounts, cases saved on the server, hybrid search over every file." without="Browser-only chamber; nothing saved on a server." />
          <Row
            on={status?.search === "ready"}
            name="Search model"
            env="multilingual-e5-small · runs locally"
            adds="Search by meaning in Hindi, English and Hinglish — no key, data stays here."
            without={status?.search === "loading" ? "Loading… keyword and spelling search meanwhile." : "Keyword and spelling search."}
          />
        </ul>
        {mode !== "ai" && (
          <div className="mt-5 grid gap-5 rounded-2xl border border-brass/20 bg-brass/[0.04] p-4 sm:p-5 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="eyebrow text-brass">Turn on AI mode</p>
              <p className="mt-2 font-display text-[21px] leading-tight text-fg">Run your own copy and put your keys in .env</p>
              <p className="mt-2 text-[13px] leading-relaxed text-fg-3">
                Keys never go in the browser. They live in a <span className="font-mono text-fg-2">.env</span> file next to docker-compose.yml on your machine. Every key is optional — add one, restart, and that part upgrades.
              </p>
            </div>
            <SelfHostSteps />
          </div>
        )}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <FlowCheck />

        <section className="slab rounded-2xl p-5">
          <p className="eyebrow">Wispr Notetaker</p>
          <h2 className="mt-1 font-display text-[24px] text-fg">Client meetings</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-fg-2">
            Connect your Wispr account once (read-only, over Wispr&apos;s MCP). New Notetaker meetings then appear in Meetings, ready to become cases.
          </p>
          <Link href="/app/meetings" className="btn-ghost mt-4 inline-flex h-9 items-center rounded-full px-4 text-[13px]">
            Connect in Meetings →
          </Link>
        </section>
      </div>

      <section className="mt-4 slab rounded-2xl p-5">
        <p className="eyebrow">WhatsApp</p>
        <h2 className="mt-1 font-display text-[24px] text-fg">Client updates &amp; talking to Munshi</h2>
        {storeMode !== "remote" ? (
          <p className="mt-2 text-[13.5px] text-fg-3">Real WhatsApp needs the database and your Meta keys. Run your own copy (steps above), add the WhatsApp keys to .env, and this panel opens.</p>
        ) : (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-[12.5px] text-fg-2">Your WhatsApp number (to talk to Munshi)</span>
                <input value={advNo} onChange={(e) => setAdvNo(e.target.value)} placeholder="98xxxxxxxx" className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-black/25 px-3 text-[14px] text-fg outline-none focus:border-brass/50" />
              </label>
              <label className="block">
                <span className="text-[12.5px] text-fg-2">Send every client update to this test number</span>
                <input value={testNo} onChange={(e) => setTestNo(e.target.value)} placeholder="Leave empty to use each client's number" className="mt-1.5 h-10 w-full rounded-xl border border-white/10 bg-black/25 px-3 text-[14px] text-fg outline-none focus:border-brass/50" />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={savePrefs} className="btn-brass inline-flex h-9 items-center rounded-full px-4 text-[13px] font-medium">
                Save
              </button>
              <button onClick={sendTest} disabled={!status?.whatsapp || !(testNo || advNo)} className="btn-ghost inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] disabled:opacity-40">
                <Send className="size-3.5" /> Send a test message
              </button>
              {saved && <span className="text-[12.5px] text-jade">{saved}</span>}
            </div>
            {test && <p className={cx("mt-2 text-[13px]", test.ok ? "text-jade" : "text-saffron")}>{test.text}</p>}
            {!status?.whatsapp && <p className="mt-2 text-[12.5px] text-fg-3">Add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID to send for real.</p>}
            <div className="mt-5 rounded-xl border border-white/[0.07] bg-black/20 p-4 text-[12.5px] leading-relaxed text-fg-3">
              <p className="text-fg-2">To talk to Munshi on WhatsApp, point Meta&apos;s webhook here (needs a public HTTPS address):</p>
              <p className="mt-2 flex items-center gap-2 font-mono text-[12px] text-fg">
                {webhook}
                <button onClick={() => navigator.clipboard?.writeText(webhook)} className="text-fg-3 hover:text-fg" aria-label="Copy">
                  <Copy className="size-3.5" />
                </button>
              </p>
              <p className="mt-2">Verify token: the value of WHATSAPP_VERIFY_TOKEN. Subscribe to the “messages” field. Then send Munshi a voice note: “Gupta case, agli tareekh 14 January”.</p>
            </div>
          </>
        )}
      </section>

      <section className="mt-4 slab flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <p className="eyebrow">Account</p>
          <p className="mt-1 text-[15px] text-fg">{user ? `${user.name}${user.email ? ` · ${user.email}` : ""}` : "Browser-only chamber"}</p>
          <p className="text-[12.5px] text-fg-3">{user?.kind === "demo" ? "A private demo chamber for this browser." : user ? "Your chamber." : "Nothing is saved on a server."}</p>
        </div>
        <div className="flex gap-2">
          {user?.kind !== "advocate" && (
            <Link href="/signin?new=1" className="btn-ghost inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px]">
              <Keyboard className="size-3.5" /> Create your own chamber
            </Link>
          )}
          {user && (
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/";
              }}
              className="btn-ghost inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px]"
            >
              <LogOut className="size-3.5" /> Sign out
            </button>
          )}
        </div>
      </section>
      {me === null && storeMode === "remote" && <div className="hidden" />}
    </div>
  );
}
