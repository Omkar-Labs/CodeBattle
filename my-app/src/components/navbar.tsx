import Link from "next/link";
import { UserNav } from "@/components/auth/user-nav";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-outline-variant/60 bg-surface/55 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-6 lg:px-10">
        {/* Brand Mark & Arena Tag */}
        <Link
          href="/"
          className="group inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
        >
          <span
            className="inline-flex size-9 items-center justify-center rounded-sm bg-primary text-on-primary transition-colors duration-100 ease-out group-hover:bg-volt group-hover:text-on-volt"
            aria-hidden="true"
          >
            <svg
              className="size-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="square"
              strokeLinejoin="miter"
            >
              <path d="M4 20L20 4M14 4h6v6M4 10l4-4M14 20l6-6" />
            </svg>
          </span>
          <span className="flex items-baseline gap-2">
            <span className="font-headline text-[26px] font-bold uppercase leading-none tracking-wider text-on-surface md:text-[36px]">
              CodeBattle
            </span>
            <span className="hidden font-mono text-xs font-semibold uppercase tracking-[1.5px] text-primary sm:inline-block">
              {"// ARENA"}
            </span>
          </span>
        </Link>

        {/* Top-Right Corner: Log In & Sign Up (or signed-in user actions) */}
        <nav aria-label="Account access">
          <UserNav />
        </nav>
      </div>
    </header>
  );
}
