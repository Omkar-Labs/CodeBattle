"use client";

import { createAuthClient } from "better-auth/react";
import { usernameClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  // Omit baseURL in the browser when unset so requests stay same-origin across ports & previews
  baseURL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  plugins: [usernameClient()],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
} = authClient;
