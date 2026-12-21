import Link from "next/link";
import { ArrowRight, CalendarCheck2, ListPlus, RotateCcw } from "lucide-react";
import { PublicCatalogGrid } from "@/components/catalog/public-catalog-grid";
import { PublicHeader } from "@/components/layout/public-header";
import { LendLoopMark } from "@/components/tools/category-icon";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    icon: ListPlus,
    title: "List what gathers dust",
    body: "Post drills, tents, shears, or Dutch ovens with condition notes in under a minute.",
  },
  {
    icon: CalendarCheck2,
    title: "Request clear dates",
    body: "Pick inclusive dates. Owners approve without double-booking thanks to atomic checks.",
  },
  {
    icon: RotateCcw,
    title: "Return & stay on track",
    body: "Automated n8n notifications and overdue reminders keep handoffs calm and reliable.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* Compact editorial hero + live public preview visible above the fold */}
        <section className="border-b border-[var(--color-border)] bg-[var(--color-canvas)]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--color-forest)]">
                Neighborhood tool board
              </p>
              <h1 className="font-display mt-3 text-[clamp(2.2rem,4vw,3.35rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[var(--color-ink)]">
                Borrow what you need. Lend what you don&apos;t.
              </h1>
              <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-[var(--color-ink-muted)]">
                A quiet, shared inventory for neighbors. Browse what&apos;s on the shelf right now —
                sign in to see full details, request dates, or share a tool of your own.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/sign-in">
                    Sign in to lend or borrow
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <p className="mt-4 text-xs text-[var(--color-ink-muted)]">
                Privacy first: public listings show tool names and categories only.
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-ink-muted)]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[var(--color-forest)]"
                  />
                  Live now · Available to borrow
                </span>
                <a
                  href="#available-tools"
                  className="text-xs font-medium text-[var(--color-forest)] hover:underline"
                >
                  View all
                </a>
              </div>
              <PublicCatalogGrid variant="preview" />
            </div>
          </div>
        </section>

        {/* Full read-only catalog */}
        <section id="available-tools" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--color-ink)]">
                Available tools right now
              </h2>
              <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                Read-only snapshot pulled live from Convex. Owner details stay private until you
                sign in.
              </p>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/sign-in">Sign in to request</Link>
            </Button>
          </div>
          <PublicCatalogGrid variant="full" />
        </section>

        {/* Concise 3-step explainer */}
        <section className="border-t border-[var(--color-border)] bg-[var(--color-surface-subtle)]/55">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <h2 className="text-lg font-semibold tracking-tight text-[var(--color-ink)]">
              How LendLoop works
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-sage-bg)] text-[var(--color-sage-ink)]">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 text-sm font-semibold text-[var(--color-ink)]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                      {step.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[var(--color-forest-deep)] text-[var(--color-footer-ink)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <LendLoopMark className="bg-[var(--color-forest)]" />
            <div>
              <p className="text-sm font-semibold">LendLoop</p>
              <p className="text-xs opacity-80">Neighborhood sharing, zero clutter.</p>
            </div>
          </div>
          <p className="text-xs opacity-75">
            Built with Next.js, Clerk, Convex &amp; n8n.
          </p>
        </div>
      </footer>
    </div>
  );
}
