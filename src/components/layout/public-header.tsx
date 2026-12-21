"use client";

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LendLoopMark } from "@/components/tools/category-icon";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[var(--color-ink)]">
          <LendLoopMark />
          <span className="text-base font-semibold tracking-tight">LendLoop</span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-3">
          <Show when="signed-out">
            <Button asChild size="sm">
              <Link href="/sign-in">
                <span>
                  Sign in<span className="hidden sm:inline"> to lend or borrow</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </Show>
          <Show when="signed-in">
            <Button asChild variant="secondary" size="sm">
              <Link href="/tools">Open board</Link>
            </Button>
            <UserButton />
          </Show>
        </nav>
      </div>
    </header>
  );
}
