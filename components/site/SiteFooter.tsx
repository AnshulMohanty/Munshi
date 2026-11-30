import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";

export function SiteFooter() {
  return (
    <footer className="relative border-t border-white/[0.06] bg-desk">
      <div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark size={30} />
          <p className="mt-4 max-w-[340px] text-[14px] leading-relaxed text-fg-3">
            A voice-first court clerk for India&apos;s district-court advocates. Built for <span className="text-fg-2">India Runs on Voice</span> with
            Wispr Flow.
          </p>
        </div>
        <div className="space-y-2.5 text-[14px]">
          <p className="eyebrow mb-3">Product</p>
          <Link className="block text-fg-2 hover:text-fg" href="/app">Demo chamber</Link>
          <Link className="block text-fg-2 hover:text-fg" href="/how-it-works">How it works</Link>
          <Link className="block text-fg-2 hover:text-fg" href="/languages">Languages</Link>
        </div>
        <div className="space-y-2.5 text-[14px]">
          <p className="eyebrow mb-3">Why</p>
          <Link className="block text-fg-2 hover:text-fg" href="/impact">Impact</Link>
          <Link className="block text-fg-2 hover:text-fg" href="/how-it-works#trust">Law in code</Link>
          <Link className="block text-fg-2 hover:text-fg" href="/how-it-works#modes">Offline &amp; AI modes</Link>
        </div>
        <div className="space-y-2.5 text-[14px]">
          <p className="eyebrow mb-3">Account</p>
          <Link className="block text-fg-2 hover:text-fg" href="/signin">Sign in</Link>
          <Link className="block text-fg-2 hover:text-fg" href="/signin?new=1">Create an account</Link>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 border-t border-white/[0.05] px-5 py-6 font-mono text-[11px] uppercase tracking-[0.12em] text-fg-3 sm:px-8">
        <span>Every document is a draft for the advocate&apos;s approval.</span>
        <span>© 2026 Munshi</span>
      </div>
    </footer>
  );
}
