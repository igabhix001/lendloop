"use client";

import { useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

export interface CurrentUser {
  _id: Id<"users">;
  displayName: string;
  role: "user" | "admin";
  isTrustedLender: boolean;
}

const CurrentUserContext = createContext<CurrentUser | null>(null);

export function useCurrentUser(): CurrentUser {
  const ctx = useContext(CurrentUserContext);
  if (!ctx) {
    throw new Error("useCurrentUser must be used inside AuthReadyGate.");
  }
  return ctx;
}

function BootstrappedContent({ children }: { children: ReactNode }) {
  const upsertCurrent = useMutation(api.users.upsertCurrent);
  const currentUser = useQuery(api.users.getCurrent);
  const attemptedRef = useRef(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser !== null || attemptedRef.current) return;
    attemptedRef.current = true;
    void upsertCurrent().catch((err: unknown) => {
      attemptedRef.current = false;
      setBootstrapError(
        err instanceof Error ? err.message : "Could not initialize your neighborhood profile.",
      );
    });
  }, [currentUser, upsertCurrent]);

  if (bootstrapError) {
    return (
      <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="text-sm font-medium text-[var(--color-rose-ink)]">{bootstrapError}</p>
        <Button
          className="mt-4"
          onClick={() => {
            setBootstrapError(null);
            attemptedRef.current = false;
          }}
        >
          Retry setup
        </Button>
      </div>
    );
  }

  if (currentUser === undefined || currentUser === null) {
    return (
      <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-forest)]" />
        <p className="mt-3 text-sm text-[var(--color-ink-muted)]">
          Setting up your LendLoop profile…
        </p>
      </div>
    );
  }

  return (
    <CurrentUserContext.Provider value={currentUser}>
      {children}
    </CurrentUserContext.Provider>
  );
}

/**
 * Waits for BOTH Convex auth readiness (useConvexAuth) AND successful transactional
 * profile initialization (users.upsertCurrent) before mounting protected queries.
 */
export function AuthReadyGate({ children }: { children: ReactNode }) {
  const { isLoaded: clerkLoaded, isSignedIn } = useAuth();
  const { isLoading: convexLoading, isAuthenticated } = useConvexAuth();

  if (!clerkLoaded || convexLoading) {
    return (
      <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-border)] border-t-[var(--color-forest)]" />
        <p className="mt-3 text-sm text-[var(--color-ink-muted)]">
          Connecting securely to LendLoop…
        </p>
      </div>
    );
  }

  if (!isSignedIn || !isAuthenticated) {
    return (
      <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-2xl font-medium tracking-tight text-[var(--color-ink)]">
          Sign in to lend or borrow
        </h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          Join your neighborhood board to view tool availability, request loans, and share tools.
        </p>
        <Button asChild className="mt-6">
          <Link href="/sign-in">Sign in to lend or borrow</Link>
        </Button>
      </div>
    );
  }

  return <BootstrappedContent>{children}</BootstrappedContent>;
}
