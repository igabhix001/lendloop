import { expect, test } from "@playwright/test";
import path from "node:path";

const SCREENSHOT_DIR = path.resolve(
  process.env.LENDLOOP_SHOT_DIR ?? "test-results/screenshots",
);

test.describe("Public landing & catalog", () => {
  test("renders LendLoop branding, tagline, Sign in CTA, and live public catalog across 4 viewports", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Borrow what you need/i,
    );
    await expect(
      page.getByRole("link", { name: /Sign in to lend or borrow/i }).first(),
    ).toBeVisible();

    // Live Convex public catalog displays available seeded items without owner info.
    await expect(page.getByText("Cordless Hammer Drill (18V)").first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Maya Patel")).toHaveCount(0);
    await expect(page.getByText("Trusted Lender")).toHaveCount(0);
    await expect(page.getByText("Orbital Sander (5 in)")).toHaveCount(0);
    await expect(page.getByText("Electric Pressure Washer")).toHaveCount(0);

    for (const width of [390, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `horizontal overflow at ${width}px`).toBe(false);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `landing-${width}.png`),
        fullPage: width === 1440 || width === 390,
      });
    }

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Sign in/i).first()).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "sign-in-1280.png"),
      fullPage: true,
    });

    expect(errors).toEqual([]);
  });
});
