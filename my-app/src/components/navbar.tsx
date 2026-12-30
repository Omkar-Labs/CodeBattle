import Link from "next/link";
import { Swords } from "lucide-react";
import { UserNav } from "@/components/auth/user-nav";
import { NavLinks } from "@/components/nav-links";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-white/[0.06] bg-surface/65 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-6 lg:px-10">
        <div className="flex items-center gap-6">
          {/* Clean Brand Mark */}
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <span
              className="inline-flex size-8 items-center justify-center rounded-md bg-primary text-white shadow-[0_0_20px_-4px_rgba(255,90,31,0.55)] transition-transform duration-200 ease-out group-hover:scale-105"
              aria-hidden="true"
            >
              <Swords className="size-4" strokeWidth={2.2} />
            </span>
            <span className="font-headline text-[24px] font-extrabold uppercase leading-none tracking-[0.04em] text-white md:text-[26px]">
              Code<span className="text-primary">Battle</span>
            </span>
          </Link>

          <NavLinks />
        </div>

        {/* Top-Right Corner: Log In & Sign Up (or signed-in user actions) */}
        <nav aria-label="Account access">
          <UserNav />
        </nav>
      </div>
    </header>
  );
}
