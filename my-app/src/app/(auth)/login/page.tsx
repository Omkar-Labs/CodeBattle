import { Suspense } from "react";
import { LoginGate } from "@/components/auth/login-gate";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <Suspense fallback={<Skeleton className="h-[520px] w-full max-w-lg rounded-xl" />}>
        <LoginGate />
      </Suspense>
    </div>
  );
}
