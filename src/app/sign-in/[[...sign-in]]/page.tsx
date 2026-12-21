import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { LendLoopMark } from "@/components/tools/category-icon";

export default function SignInPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-[var(--color-canvas)] px-4 py-12">
      <Link href="/" className="mb-6 flex items-center gap-2.5 text-[var(--color-ink)]">
        <LendLoopMark />
        <span className="text-lg font-semibold tracking-tight">LendLoop</span>
      </Link>
      <Suspense fallback={<div className="text-sm text-[var(--color-ink-muted)]">Loading sign-in…</div>}>
        <SignIn fallbackRedirectUrl="/tools" signUpUrl="/sign-up" />
      </Suspense>
    </div>
  );
}
