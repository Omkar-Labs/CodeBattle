"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { signIn } from "@/lib/auth-client";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";

export function LoginForm({
  onBackToExtension,
}: {
  onBackToExtension?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl") || "";
  const callbackURL =
    rawCallback.startsWith("/") && !rawCallback.startsWith("//")
      ? rawCallback
      : "/dashboard";

  const [mode, setMode] = useState<"username" | "email">("username");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result =
        mode === "username"
          ? await signIn.username({
              username: username.trim(),
              password,
            })
          : await signIn.email({
              email: email.trim(),
              password,
            });

      if (result.error) {
        setError(result.error.message ?? "Invalid credentials.");
        return;
      }

      router.push(callbackURL);
      router.refresh();
    } catch {
      setError("Something went wrong while signing in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Welcome back
        </CardTitle>
        <CardDescription>
          Sign in to continue your CodeBattle streak
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <SocialAuthButtons callbackURL={callbackURL} onError={setError} />

        <FieldSeparator>or continue with</FieldSeparator>

        <Tabs
          value={mode}
          onValueChange={(value) => {
            setMode(value as "username" | "email");
            setError("");
          }}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="username">Username</TabsTrigger>
            <TabsTrigger value="email">Email</TabsTrigger>
          </TabsList>

          <form onSubmit={handleSubmit} className="mt-4">
            <FieldGroup>
              <TabsContent value="username" className="mt-0">
                <Field>
                  <FieldLabel htmlFor="login-username">Username</FieldLabel>
                  <Input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    placeholder="coder_ninja"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required={mode === "username"}
                  />
                </Field>
              </TabsContent>

              <TabsContent value="email" className="mt-0">
                <Field>
                  <FieldLabel htmlFor="login-email">Email</FieldLabel>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required={mode === "email"}
                  />
                </Field>
              </TabsContent>

              <Field>
                <FieldLabel htmlFor="login-password">Password</FieldLabel>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>

              {error && (
                <p
                  role="alert"
                  className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                )}
                Sign in
              </Button>
            </FieldGroup>
          </form>
        </Tabs>
      </CardContent>

      <CardFooter className="flex flex-col gap-2 text-center text-sm text-muted-foreground">
        <div>
          Don&apos;t have an account?&nbsp;
          <Link
            href="/signup"
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            Sign up
          </Link>
        </div>
        {onBackToExtension && (
          <button
            type="button"
            onClick={onBackToExtension}
            className="text-xs text-zinc-500 underline-offset-4 hover:text-zinc-300 hover:underline"
          >
            View Chrome extension instructions again
          </button>
        )}
      </CardFooter>
    </Card>
  );
}
