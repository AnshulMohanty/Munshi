"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { AudioLines, FolderOpen, LayoutGrid, Settings2 } from "lucide-react";
import { Mark } from "@/components/brand/Logo";
import { useMunshi } from "@/lib/store";

export const NAV = [
  { href: "/app", label: "Today", icon: LayoutGrid },
  { href: "/app/cases", label: "Cases", icon: FolderOpen },
  { href: "/app/meetings", label: "Meetings", icon: AudioLines },
];

export function isActive(path: string, href: string) {
  if (href === "/app") return path === "/app";
  if (href === "/app/cases") return path.startsWith("/app/cases") || path.startsWith("/app/case/");
  return path.startsWith(href);
}

export function Rail() {
  const path = usePathname();
  const user = useMunshi((s) => s.user);
  const initials = (user?.name ?? "AM").replace(/^Adv\.?\s*/, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  return (
    <aside className="hidden w-[76px] shrink-0 flex-col items-center border-r border-white/[0.06] bg-[#0a0a0c] py-4 md:flex">
      <Link href="/" className="mb-6 grid size-11 place-items-center rounded-2xl transition hover:bg-white/[0.05]" aria-label="Munshi home">
        <Mark size={28} />
      </Link>
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const on = isActive(path, href);
          return (
            <Link key={href} href={href} className="group relative flex w-[60px] flex-col items-center gap-1 rounded-xl py-2.5" aria-label={label}>
              {on && <motion.span layoutId="rail-on" className="absolute inset-0 rounded-xl bg-white/[0.06]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              {on && <motion.span layoutId="rail-bar" className="absolute -left-2 top-3 h-6 w-[3px] rounded-full bg-brass" />}
              <Icon className={`relative size-[19px] transition ${on ? "text-fg" : "text-fg-3 group-hover:text-fg-2"}`} strokeWidth={1.7} />
              <span className={`relative text-[10.5px] ${on ? "text-fg" : "text-fg-3 group-hover:text-fg-2"}`}>{label}</span>
            </Link>
          );
        })}
      </nav>
      <Link
        href="/app/settings"
        className={`mb-3 grid size-10 place-items-center rounded-xl transition ${isActive(path, "/app/settings") ? "bg-white/[0.07] text-fg" : "text-fg-3 hover:text-fg-2"}`}
        aria-label="Settings"
        title="Settings"
      >
        <Settings2 className="size-[18px]" strokeWidth={1.7} />
      </Link>
      <Link
        href="/app/settings"
        className="grid size-9 place-items-center rounded-full bg-gradient-to-b from-brass/40 to-brass/10 font-mono text-[11px] text-brass-2 ring-1 ring-brass/30"
        title={user?.name ?? "Demo chamber"}
      >
        {initials}
      </Link>
    </aside>
  );
}
