import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { LendLoopWordmark } from "@/components/tools/category-icon";

export default function SignUpPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[var(--color-canvas)] px-4 py-12">
      <Link href="/" className="mb-6 inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-forest)]">
        <LendLoopWordmark className="h-11" />
      </Link>
      <Suspense fallback={<div className="text-sm text-[var(--color-ink-muted)]">Loading sign-up…</div>}>
        <SignUp fallbackRedirectUrl="/tools" signInUrl="/sign-in" />
      </Suspense>
    </div>
  );
}
