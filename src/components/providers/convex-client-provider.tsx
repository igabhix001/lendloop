"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  if (!convex) {
    return (
      <div className="mx-auto max-w-xl p-8 text-sm text-[var(--color-rose-ink)]">
        Missing <code>NEXT_PUBLIC_CONVEX_URL</code> environment variable.
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <ClerkProvider
        appearance={{
          variables: {
            colorPrimary: "#173f35",
            colorBackground: "#ffffff",
            colorForeground: "#1a241e",
            colorMutedForeground: "#4a574f",
            colorBorder: "#d7ded4",
            borderRadius: "0.625rem",
            fontFamily: "var(--font-plus-jakarta), ui-sans-serif, system-ui, sans-serif",
          },
          elements: {
            card: "shadow-[0_2px_6px_rgb(23_63_53/0.06),0_18px_40px_-14px_rgb(23_63_53/0.14)] border border-[#d7ded4]",
            headerTitle: "font-semibold tracking-tight",
            formButtonPrimary: "bg-[#173f35] hover:bg-[#113028] text-[#f8f6ef] shadow-none",
          },
        }}
      >
        <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
          {children}
        </ConvexProviderWithClerk>
      </ClerkProvider>
    </MotionConfig>
  );
}
