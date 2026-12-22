"use client";

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LendLoopWordmark } from "@/components/tools/category-icon";
import { Button } from "@/components/ui/button";
import { ScrollProgressRule } from "@/components/ui/crafted-primitives";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)]/80 bg-[var(--color-canvas)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-forest)]"
        >
          <LendLoopWordmark className="h-7 sm:h-9" />
        </Link>

        <nav aria-label="Page sections" className="hidden items-center gap-6 md:flex">
          <a
            href="#available-tools"
            className="text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
          >
            Available tools
          </a>
          <a
            href="#categories"
            className="text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
          >
            Categories
          </a>
          <a
            href="#how-it-works"
            className="text-sm font-medium text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
          >
            How it works
          </a>
        </nav>

        <div className="flex items-center gap-3">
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
        </div>
      </div>
      <ScrollProgressRule />
    </header>
  );
}
