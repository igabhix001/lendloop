import { SignIn } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Lock } from "lucide-react";
import { LendLoopWordmark } from "@/components/tools/category-icon";

export default function SignInPage() {
  return (
    <div className="grid min-h-svh grid-cols-1 bg-[var(--color-canvas)] lg:grid-cols-12">
      {/* Editorial brand panel (desktop) */}
      <div className="relative hidden overflow-hidden bg-[var(--color-forest-deep)] lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <Image
          src="/images/community-handoff.webp"
          alt="Neighbors handing off a wooden crate of garden tools on a sunlit porch"
          fill
          priority
          sizes="42vw"
          className="object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#102620]/92 via-[#102620]/45 to-[#102620]/55"
        />

        <Link
          href="/"
          className="relative z-10 inline-flex w-fit items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-honey)]"
        >
          <LendLoopWordmark tone="dark" />
        </Link>

        <div className="relative z-10 space-y-4">
          <p className="font-display text-3xl font-medium leading-[1.12] tracking-[-0.025em] text-[var(--color-footer-ink)]">
            Borrow what you need.{" "}
            <span className="italic text-[var(--color-honey)]">Lend what you don&apos;t.</span>
          </p>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--color-footer-ink)]/80">
            Sign in to view full tool descriptions, request inclusive dates, and track automated
            notifications on every loan.
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--color-footer-ink)]/70">
            <Lock className="h-3.5 w-3.5 text-[var(--color-honey)]" aria-hidden="true" />
            Protected by Clerk &amp; backend-enforced Convex authorization.
          </p>
        </div>
      </div>

      {/* Form column */}
      <div className="flex flex-col items-center justify-center px-4 py-12 lg:col-span-7 lg:px-10">
        <Link
          href="/"
          className="mb-8 inline-flex items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-forest)] lg:hidden"
        >
          <LendLoopWordmark />
        </Link>
        <Suspense
          fallback={
            <div className="text-sm text-[var(--color-ink-muted)]">Loading sign-in…</div>
          }
        >
          <SignIn fallbackRedirectUrl="/tools" signUpUrl="/sign-up" />
        </Suspense>
      </div>
    </div>
  );
}
