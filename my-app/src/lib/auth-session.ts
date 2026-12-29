import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/**
 * Server-side helper to fetch the current Better Auth session.
 *
 * Because Next.js 16 Cache Components are enabled, call this inside a
 * Server Component wrapped in <Suspense>, inside a Route Handler, or
 * inside a Server Action.
 */
export async function getServerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}
