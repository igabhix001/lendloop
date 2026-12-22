"use client";

import { UserButton } from "@clerk/nextjs";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ClipboardList,
  Compass,
  Inbox,
  Package,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useCurrentUser } from "@/components/layout/auth-ready-gate";
import { SPRING_INDICATOR } from "@/components/motion/motion-primitives";
import { LendLoopWordmark } from "@/components/tools/category-icon";
import { ToolFormDialog } from "@/components/tools/tool-form-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const BASE_NAV = [
  { href: "/tools", label: "Browse", icon: Compass },
  { href: "/my-listings", label: "My listings", icon: Package },
  { href: "/my-requests", label: "My requests", icon: ClipboardList },
  { href: "/incoming", label: "Incoming", icon: Inbox },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const user = useCurrentUser();
  const [createOpen, setCreateOpen] = useState(false);

  const navItems =
    user.role === "admin"
      ? [...BASE_NAV, { href: "/admin", label: "Admin", icon: ShieldCheck }]
      : BASE_NAV;

  return (
    <div className="flex min-h-svh flex-col bg-[var(--color-canvas)]">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)]/85 bg-[var(--color-canvas)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6 lg:gap-8">
            <Link
              href="/tools"
              className="inline-flex shrink-0 items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-forest)]"
            >
              <LendLoopWordmark className="h-7 sm:h-8.5" />
            </Link>

            <nav aria-label="Workspace navigation" className="hidden items-center gap-0.5 md:flex">
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150",
                      active
                        ? "text-[var(--color-ink)]"
                        : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="workspace-nav-pill"
                        transition={SPRING_INDICATOR}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_1px_2px_rgb(23_63_53/0.05)]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {user.role === "admin" && (
              <Link
                href="/admin"
                aria-current={pathname.startsWith("/admin") ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center justify-center rounded-lg border px-2.5 text-xs font-medium transition-colors md:hidden",
                  pathname.startsWith("/admin")
                    ? "border-[var(--color-forest)] bg-[var(--color-sage-bg)] text-[var(--color-forest)]"
                    : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-forest)] hover:border-[var(--color-border-strong)]",
                )}
                aria-label="Admin console"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">List tool</span>
              <span className="sm:hidden">List</span>
            </Button>
            <UserButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 pb-24 sm:px-6 md:py-9 md:pb-14 lg:px-8">
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-surface)]/96 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4">
          {BASE_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active
                    ? "text-[var(--color-forest)]"
                    : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-indicator"
                    transition={SPRING_INDICATOR}
                    aria-hidden="true"
                    className="absolute inset-x-5 top-0 h-[2.5px] rounded-b-full bg-[var(--color-forest)]"
                  />
                )}
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                <span>
                  {item.label === "My listings"
                    ? "Listings"
                    : item.label === "My requests"
                      ? "Requests"
                      : item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ToolFormDialog open={createOpen} onOpenChange={setCreateOpen} mode="create" />
    </div>
  );
}
