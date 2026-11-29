"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { ModeBadge } from "./ModeBadge";

const LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/languages", label: "Languages" },
  { href: "/impact", label: "Impact" },
];

export function SiteNav() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-3 sm:px-5 sm:pt-4">
      <nav
        className={`glass-bar pointer-events-auto flex w-full items-center justify-between gap-3 rounded-full pl-4 pr-2 transition-all duration-500 ${
          scrolled ? "h-[54px] max-w-[1080px]" : "h-[62px] max-w-[1240px]"
        }`}
      >
        <Link href="/" className="shrink-0" aria-label="Munshi home">
          <Wordmark size={26} />
        </Link>
        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`relative rounded-full px-3.5 py-2 text-[13.5px] transition ${path === l.href ? "text-fg" : "text-fg-2 hover:text-fg"}`}
            >
              {path === l.href && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/[0.07]" />}
              <span className="relative">{l.label}</span>
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ModeBadge />
          </div>
          <Link
            href="/app"
            className="btn-brass group hidden h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium sm:inline-flex"
          >
            Open the demo
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
          <button className="grid size-10 place-items-center rounded-full text-fg md:hidden" onClick={() => setOpen(true)} aria-label="Menu">
            <Menu className="size-5" />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-[70] bg-desk/95 backdrop-blur-xl md:hidden"
          >
            <div className="flex h-[70px] items-center justify-between px-5">
              <Wordmark size={26} />
              <button className="grid size-10 place-items-center" onClick={() => setOpen(false)} aria-label="Close">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex flex-col gap-2 px-6 pt-6">
              {[{ href: "/", label: "Home" }, ...LINKS].map((l, i) => (
                <motion.div key={l.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.05 * i } }}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="block py-2 font-display text-[40px] leading-tight text-fg">
                    {l.label}
                  </Link>
                </motion.div>
              ))}
              <div className="mt-6 flex items-center gap-3">
                <ModeBadge compact />
                <Link href="/app" className="btn-brass inline-flex h-11 items-center rounded-full px-5 text-[14px] font-medium">
                  Open the demo
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
