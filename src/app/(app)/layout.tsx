import type { ReactNode } from "react";
import { AuthReadyGate } from "@/components/layout/auth-ready-gate";
import { AppShell } from "@/components/layout/app-shell";

export default function AuthenticatedLayout({ children }: { children: ReactNode }) {
  return (
    <AuthReadyGate>
      <AppShell>{children}</AppShell>
    </AuthReadyGate>
  );
}
