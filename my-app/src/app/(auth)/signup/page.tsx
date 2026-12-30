import { Suspense } from "react";
import { ExtensionGate } from "@/components/auth/extension-gate";
import { Skeleton } from "@/components/ui/skeleton";

export default function SignupPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <Suspense fallback={<Skeleton className="h-[460px] w-full max-w-[920px] rounded-2xl" />}>
        <ExtensionGate mode="signup" />
      </Suspense>
    </div>
  );
}
