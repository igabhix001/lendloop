import { clerkMiddleware } from "@clerk/nextjs/server";

// Next.js 16 uses src/proxy.ts instead of middleware.ts.
// Convex remains the authorization source of truth; clerkMiddleware runs bare
// per @clerk/nextjs v7 guidance (createRouteMatcher is deprecated).
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
