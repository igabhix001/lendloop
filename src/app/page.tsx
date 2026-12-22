import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarCheck2,
  ListPlus,
  Lock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { PublicCatalogGrid } from "@/components/catalog/public-catalog-grid";
import { PublicHeader } from "@/components/layout/public-header";
import {
  FadeInView,
  HeroReveal,
  StaggerGrid,
  StaggerItem,
} from "@/components/motion/motion-primitives";
import { LendLoopWordmark } from "@/components/tools/category-icon";
import { Button } from "@/components/ui/button";
import {
  AnimatedShinyBadge,
  MagneticCta,
  SpotlightCard,
  TiltEditorialFrame,
} from "@/components/ui/crafted-primitives";
import { EditorialAccordionGallery } from "@/components/ui/editorial-accordion-gallery";

const EDITORIAL_STORIES = [
  {
    src: "/images/story-repair.webp",
    alt: "Socket wrench, brass calipers, sanding block, and pencil on an oak tabletop",
    label: "Workshop & repair",
    caption: "Drills, sanders, hex sets, and torque wrenches for weekend projects.",
  },
  {
    src: "/images/story-garden.webp",
    alt: "Steel hedge shears, rolled canvas tent pack, and terracotta pots on a sunlit cedar bench",
    label: "Garden & outdoors",
    caption: "Hedge shears, pressure washers, and tents ready for sunny weekends.",
  },
  {
    src: "/images/story-kitchen.webp",
    alt: "Matte forest-green cast-iron Dutch oven with wooden spoons on a sunlit dining table",
    label: "Kitchen & gatherings",
    caption: "Dutch ovens and folding tables you only reach for a few times a year.",
  },
];

const STEPS = [
  {
    num: "01",
    icon: ListPlus,
    title: "List what gathers dust",
    body: "Post drills, tents, shears, or Dutch ovens with condition notes in under a minute.",
  },
  {
    num: "02",
    icon: CalendarCheck2,
    title: "Request clear dates",
    body: "Choose inclusive pickup and return dates. Atomic backend checks prevent double-booking.",
  },
  {
    num: "03",
    icon: RotateCcw,
    title: "Return & stay on track",
    body: "Signed n8n notifications and daily overdue reminders keep every handoff calm.",
  },
];

const TRUST_PILLARS = [
  {
    icon: Lock,
    title: "Privacy first by design",
    body: "Anonymous visitors see only tool names and categories — never IDs, owners, emails, or street addresses.",
  },
  {
    icon: ShieldCheck,
    title: "Transactional date protection",
    body: "Approvals revalidate availability inside Convex OCC, blocking overlaps and unreturned overdue loans.",
  },
  {
    icon: BellRing,
    title: "Observable automation",
    body: "HMAC-signed webhooks record request alerts and daily reminders right on each loan's activity timeline.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* Asymmetric editorial hero — crisp typography paired with sunlit workshop photography */}
        <section className="border-b border-[var(--color-border)] bg-[var(--color-canvas)]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-16">
            <div className="lg:col-span-6">
              <HeroReveal delay={0}>
                <AnimatedShinyBadge>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[var(--color-honey)] ring-2 ring-[var(--color-forest)]/25"
                  />
                  Neighborhood tool-lending board
                </AnimatedShinyBadge>
              </HeroReveal>

              <HeroReveal delay={0.07}>
                <h1 className="font-display mt-5 text-[clamp(2.45rem,4.6vw,3.9rem)] font-medium leading-[1.05] tracking-[-0.03em] text-[var(--color-ink)]">
                  Borrow what you need.{" "}
                  <span className="relative inline-block italic text-[var(--color-forest)]">
                    <span className="relative z-10">Lend what you don&apos;t.</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 320 18"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute -bottom-1 left-0 h-3.5 w-full text-[var(--color-honey)]/75"
                    >
                      <path
                        d="M3 12.5C68 5.2 195 3.6 317 9.8"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>
              </HeroReveal>

              <HeroReveal delay={0.14}>
                <p className="mt-5 max-w-lg text-[1rem] leading-relaxed text-[var(--color-ink-muted)]">
                  A calm, shared shelf for the tools you already own. Browse live availability on
                  this page — sign in to see full details, request dates, or share a tool with
                  neighbors.
                </p>
              </HeroReveal>

              <HeroReveal delay={0.2}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <MagneticCta>
                    <Button asChild size="lg" className="h-12 px-6 text-[0.92rem] shadow-[var(--shadow-soft)]">
                      <Link href="/sign-in">
                        Sign in to lend or borrow
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </MagneticCta>
                  <Button asChild variant="secondary" size="lg" className="h-12 px-5">
                    <a href="#available-tools">Browse live tools</a>
                  </Button>
                </div>
                <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
                  <Lock className="h-3.5 w-3.5 text-[var(--color-forest)]" aria-hidden="true" />
                  Public catalog exposes tool names and categories only.
                </p>
              </HeroReveal>
            </div>

            <HeroReveal delay={0.12} y={14} className="lg:col-span-6">
              <TiltEditorialFrame>
                <div className="relative overflow-hidden rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface-warm)] shadow-[var(--shadow-elevated)]">
                  <div className="relative aspect-[4/3] w-full">
                    <Image
                      src="/images/hero-workshop.webp"
                      alt="Sunlit home workshop workbench with a forest-green pegboard holding a cordless drill, wooden mallet, level, hex set, and canvas apron"
                      fill
                      priority
                      fetchPriority="high"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 py-3 text-xs backdrop-blur-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-[var(--color-ink)]">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[var(--color-forest)]"
                      />
                      Illustrative neighborhood shelf
                    </span>
                    <a
                      href="#available-tools"
                      className="inline-flex items-center gap-1 font-semibold text-[var(--color-forest)] hover:underline"
                    >
                      See live catalog
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </TiltEditorialFrame>
            </HeroReveal>
          </div>
        </section>

        {/* Live read-only public catalog — exact { name, category } projection */}
        <section id="available-tools" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <FadeInView>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-forest)]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--color-forest)]"
                  />
                  Live from Convex
                </p>
                <h2 className="font-display mt-2 text-[clamp(1.7rem,2.6vw,2.2rem)] font-medium tracking-[-0.025em] text-[var(--color-ink)]">
                  Available tools right now
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-[var(--color-ink-muted)]">
                  Read-only snapshot of tools ready to borrow today. Owner details, descriptions,
                  and trust badges stay private until you sign in.
                </p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href="/sign-in">
                  Sign in to request
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </FadeInView>

          <PublicCatalogGrid variant="full" />
        </section>

        {/* Editorial category scenes (clearly marked illustrative, zero listing data leakage) */}
        <section
          id="categories"
          className="scroll-mt-20 border-y border-[var(--color-border)] bg-[var(--color-surface-subtle)]/70"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <FadeInView>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-forest)]">
                    Built for everyday projects
                  </p>
                  <h2 className="font-display mt-2 text-[clamp(1.65rem,2.5vw,2.15rem)] font-medium tracking-[-0.025em] text-[var(--color-ink)]">
                    One shared shelf, fewer idle tools
                  </h2>
                </div>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Decorative editorial scenes · Not photos of specific listings
                </p>
              </div>
            </FadeInView>

            <EditorialAccordionGallery items={EDITORIAL_STORIES} />
          </div>
        </section>

        {/* Community handoff story & real engineering trust guarantees */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
            <FadeInView className="lg:col-span-6">
              <div className="overflow-hidden rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface-warm)] shadow-[var(--shadow-soft)]">
                <div className="relative aspect-[4/3] w-full">
                  <Image
                    src="/images/community-handoff.webp"
                    alt="Two smiling neighbors passing a wooden crate of garden shears and canvas gloves on a sunlit porch"
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </FadeInView>

            <FadeInView delay={0.08} className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-forest)]">
                Thoughtful by default
              </p>
              <h2 className="font-display mt-2 text-[clamp(1.7rem,2.7vw,2.3rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[var(--color-ink)]">
                Simple on the porch.{" "}
                <span className="italic text-[var(--color-forest)]">Strict under the hood.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                LendLoop keeps borrowing effortless for neighbors while enforcing privacy, date
                integrity, and signed automation strictly on the backend.
              </p>

              <ul className="mt-7 space-y-4">
                {TRUST_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <li
                      key={pillar.title}
                      className="flex items-start gap-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-sage)]/70 text-[var(--color-forest)]">
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--color-ink)]">
                          {pillar.title}
                        </h3>
                        <p className="mt-0.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                          {pillar.body}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </FadeInView>
          </div>
        </section>

        {/* Three-step editorial guide */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-[var(--color-border)] bg-[var(--color-surface-subtle)]/55"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <FadeInView>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-forest)]">
                How it works
              </p>
              <h2 className="font-display mt-2 text-[clamp(1.65rem,2.5vw,2.15rem)] font-medium tracking-[-0.025em] text-[var(--color-ink)]">
                Three calm steps from shelf to porch
              </h2>
            </FadeInView>

            <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <StaggerItem key={step.title}>
                    <div className="flex h-full flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-sage)]/75 text-[var(--color-forest)]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="font-display text-2xl font-medium text-[var(--color-border-strong)]/60 tabular-nums">
                          {step.num}
                        </span>
                      </div>
                      <h3 className="mt-5 text-[0.95rem] font-semibold text-[var(--color-ink)]">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                        {step.body}
                      </p>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          </div>
        </section>

        {/* Final warm sage CTA banner */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <FadeInView>
            <SpotlightCard className="flex flex-col items-start justify-between gap-6 rounded-[24px] border border-[var(--color-forest)]/15 bg-[var(--color-sage)]/65 p-8 sm:flex-row sm:items-center sm:p-10 lg:p-12">
              <div className="max-w-xl">
                <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.2rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[var(--color-ink)]">
                  Ready to share your corner of the block?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  Sign in with Clerk to browse full tool details, request dates, or list something
                  sitting unused in your closet.
                </p>
              </div>
              <Button asChild size="lg" className="h-12 shrink-0 px-6">
                <Link href="/sign-in">
                  Open LendLoop
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </SpotlightCard>
          </FadeInView>
        </section>
      </main>

      <footer className="bg-[var(--color-forest-deep)] text-[var(--color-footer-ink)]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 border-b border-white/10 pb-8 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <LendLoopWordmark tone="dark" />
              <p className="text-xs text-[var(--color-footer-ink)]/75">
                Borrow what you need. Lend what you don&apos;t.
              </p>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-6 text-xs text-[var(--color-footer-ink)]/80">
              <a href="#available-tools" className="hover:text-white">
                Available tools
              </a>
              <a href="#categories" className="hover:text-white">
                Categories
              </a>
              <a href="#how-it-works" className="hover:text-white">
                How it works
              </a>
              <Link href="/sign-in" className="font-medium text-[var(--color-honey)] hover:underline">
                Sign in
              </Link>
            </nav>
          </div>
          <div className="mt-6 flex flex-col items-start justify-between gap-2 text-xs text-[var(--color-footer-ink)]/65 sm:flex-row sm:items-center">
            <p>Neighborhood sharing with zero clutter.</p>
            <p>Built with Next.js, Clerk, Convex &amp; n8n.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
