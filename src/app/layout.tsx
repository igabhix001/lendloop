import type { Metadata } from "next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LendLoop — Neighborhood Tool-Lending Board",
    template: "%s · LendLoop",
  },
  description:
    "Borrow what you need. Lend what you don't. A calm, privacy-first neighborhood board for sharing tools with reliable date checks and automated reminders.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://lendloop-opal.vercel.app",
  ),
  openGraph: {
    title: "LendLoop — Neighborhood Tool-Lending Board",
    description: "Borrow what you need. Lend what you don't.",
    type: "website",
    siteName: "LendLoop",
  },
  twitter: {
    card: "summary_large_image",
    title: "LendLoop — Neighborhood Tool-Lending Board",
    description: "Borrow what you need. Lend what you don't.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}
    >
      <body className="paper-grain min-h-svh bg-[var(--color-canvas)] text-[var(--color-ink)]">
        <ConvexClientProvider>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
