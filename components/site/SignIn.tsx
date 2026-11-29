"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { Mark } from "@/components/brand/Logo";
import { useMunshi } from "@/lib/store";

export function SignIn() {
  const params = useSearchParams();
  const router = useRouter();
  const [isNew, setIsNew] = useState(params.get("new") === "1");
  const [form, setForm] = useState({ name: "", email: "", password: "", enrolment: "", court: "", withSamples: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const r = await fetch(isNew ? "/api/auth/signup" : "/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isNew ? form : { email: form.email, password: form.password }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) {
      setErr(
        d.error === "email_taken"
          ? "That email already has a chamber. Sign in instead."
          : d.error === "wrong_credentials"
            ? "Email or password is wrong."
            : d.error === "invalid"
              ? "Please check the fields (password: 8+ characters)."
              : d.error === "db_unavailable" || r.status === 503
                ? "Accounts need the database (run with docker compose)."
                : "Something went wrong.",
      );
      return;
    }
    useMunshi.setState({ ready: false, cases: [], feed: [] });
    router.push("/app");
  };

  const field = (k: keyof typeof form, label: string, type = "text", placeholder = "") => (
    <label className="block">
      <span className="text-[12.5px] text-fg-2">{label}</span>
      <input
        type={type}
        value={form[k] as string}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
        placeholder={placeholder}
        className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-black/30 px-3.5 text-[15px] text-fg outline-none transition placeholder:text-fg-3 focus:border-brass/50"
      />
    </label>
  );

  return (
    <section className="relative grid min-h-[100svh] place-items-center px-5 pb-16 pt-32">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(700px_500px_at_50%_30%,rgb(214_173_98/0.1),transparent_70%)]" />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="glass-panel relative w-full max-w-[440px] rounded-3xl p-7">
        <Mark size={40} />
        <h1 className="mt-5 font-display text-[36px] leading-none text-fg">{isNew ? "Open your chamber" : "Welcome back"}</h1>
        <p className="mt-2 text-[14px] text-fg-3">{isNew ? "Your cases, your clients, your voice." : "Sign in to your chamber."}</p>
        <form onSubmit={submit} className="mt-6 space-y-3.5">
          {isNew && field("name", "Name", "text", "Adv. Anjali Mishra")}
          {field("email", "Email", "email", "you@chamber.in")}
          {field("password", "Password", "password", "8 characters or more")}
          {isNew && (
            <div className="grid grid-cols-2 gap-3">
              {field("enrolment", "Enrolment no.", "text", "UP/4512/2014")}
              {field("court", "Main court", "text", "CJM, Lucknow")}
            </div>
          )}
          {isNew && (
            <label className="flex items-center gap-2 text-[13px] text-fg-2">
              <input type="checkbox" checked={form.withSamples} onChange={(e) => setForm({ ...form, withSamples: e.target.checked })} className="accent-[#d6ad62]" />
              Start with the sample cases and meetings
            </label>
          )}
          {err && <p className="text-[13px] text-saffron">{err}</p>}
          <button disabled={busy} className="btn-brass flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-medium">
            {busy && <Loader2 className="size-4 animate-spin" />} {isNew ? "Create chamber" : "Sign in"}
          </button>
        </form>
        <div className="mt-5 flex items-center justify-between text-[13px]">
          <button onClick={() => setIsNew(!isNew)} className="text-brass hover:text-brass-2">
            {isNew ? "I have an account" : "Create an account"}
          </button>
          <Link href="/app" className="text-fg-3 hover:text-fg-2">
            Just try the demo →
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
