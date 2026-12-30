"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, LayoutDashboard, Trophy } from "lucide-react";
import { useSession } from "@/lib/auth-client";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/arena", label: "Today's Arena", icon: BookOpenCheck },
  { href: "/dashboard/leaderboard", label: "Leaderboard", icon: Trophy },
];

export function NavLinks() {
  const pathname = usePathname();
  const { data: session } = useSession();

  if (!session?.user) return null;

  return (
    <nav
      aria-label="Arena navigation"
      className="hidden items-center gap-1 md:flex"
    >
      {LINKS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-sans text-xs font-medium transition-colors ${
              active
                ? "bg-white/[0.08] text-white"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
            }`}
          >
            <Icon
              className={`size-3.5 ${active ? "text-primary" : "text-zinc-500"}`}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
