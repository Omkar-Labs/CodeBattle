"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { signOut, useSession } from "@/lib/auth-client";

export function UserNav() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  if (isPending) {
    return (
      <div className="flex items-center gap-2 md:gap-4">
        <Skeleton className="h-9 w-20 rounded-sm bg-surface-container-high" />
        <Skeleton className="h-9 w-20 rounded-sm bg-surface-container-high" />
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          render={<Link href="/login" />}
          nativeButton={false}
          className="h-9 rounded-md border-white/10 bg-white/[0.03] px-4 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-zinc-200 transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
        >
          Log In
        </Button>
        <Button
          render={<Link href="/signup" />}
          nativeButton={false}
          className="h-9 rounded-md bg-primary px-4 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-white shadow-[0_1px_0_0_rgba(255,255,255,0.2)_inset,0_6px_18px_-6px_rgba(255,90,31,0.65)] transition-all duration-150 hover:bg-[#ff6d38] active:scale-[0.97]"
        >
          Sign Up
        </Button>
      </div>
    );
  }

  const displayName =
    session.user.username || session.user.name || session.user.email;
  const initials = (session.user.name || session.user.email)
    .slice(0, 2)
    .toUpperCase();

  async function handleSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3 md:gap-4">
      <Link
        href="/dashboard"
        className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[1px] text-on-surface transition-colors hover:text-volt"
      >
        <Avatar size="sm" className="rounded-sm">
          <AvatarImage
            src={session.user.image ?? undefined}
            alt={displayName}
            className="rounded-sm"
          />
          <AvatarFallback className="rounded-sm bg-primary text-on-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
        <span className="hidden sm:inline">{displayName}</span>
      </Link>

      <Button
        variant="outline"
        onClick={handleSignOut}
        className="h-9 rounded-sm border-outline bg-surface-container px-4 font-label text-sm font-bold uppercase tracking-[1.2px] text-on-surface transition-colors duration-100 hover:border-primary hover:bg-surface-container hover:text-primary"
      >
        <LogOut data-icon="inline-start" />
        Sign Out
      </Button>
    </div>
  );
}
