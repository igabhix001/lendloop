import { describe, expect, it } from "vitest";
import {
  addCalendarDays,
  datesOverlapInclusive,
  formatDateInTimezone,
  inclusiveCalendarDays,
  isValidIsoDate,
  resolveAppTimezone,
} from "../convex/lib/dates";

describe("Date & timezone utilities", () => {
  it("validates real calendar dates and rejects impossible ones", () => {
    expect(isValidIsoDate("2024-02-29")).toBe(true); // leap year
    expect(isValidIsoDate("2026-02-29")).toBe(false); // non-leap year
    expect(isValidIsoDate("2026-04-31")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("2026-00-10")).toBe(false);
    expect(isValidIsoDate("26-01-01")).toBe(false);
  });

  it("handles month, year, and leap-year boundaries in addCalendarDays", () => {
    expect(addCalendarDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addCalendarDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addCalendarDays("2024-02-29", 1)).toBe("2024-03-01");
    expect(addCalendarDays("2026-02-28", 1)).toBe("2026-03-01");
  });

  it("computes inclusive calendar days accurately", () => {
    expect(inclusiveCalendarDays("2026-05-10", "2026-05-10")).toBe(1);
    expect(inclusiveCalendarDays("2026-05-10", "2026-05-12")).toBe(3);
    expect(inclusiveCalendarDays("2026-05-10", "2026-06-08")).toBe(30);
    expect(inclusiveCalendarDays("2026-05-10", "2026-06-09")).toBe(31);
  });

  it("detects inclusive date overlaps including single-day boundary touch", () => {
    expect(datesOverlapInclusive("2026-05-10", "2026-05-12", "2026-05-12", "2026-05-15")).toBe(true);
    expect(datesOverlapInclusive("2026-05-10", "2026-05-12", "2026-05-13", "2026-05-15")).toBe(false);
    expect(datesOverlapInclusive("2026-05-10", "2026-05-20", "2026-05-12", "2026-05-14")).toBe(true);
  });

  it("formats fractional UTC offsets and DST transitions with formatToParts", () => {
    // 2026-12-21T18:30:00Z -> already 2026-12-22 in Asia/Kolkata (+05:30) and Asia/Kathmandu (+05:45)
    const instant = Date.parse("2026-12-21T18:30:00Z");
    expect(formatDateInTimezone(instant, "UTC")).toBe("2026-12-21");
    expect(formatDateInTimezone(instant, "Asia/Kolkata")).toBe("2026-12-22");
    expect(formatDateInTimezone(instant, "Asia/Kathmandu")).toBe("2026-12-22");
    expect(formatDateInTimezone(instant, "America/New_York")).toBe("2026-12-21");

    // 2026-03-08 US DST spring-forward boundary
    const dstStart = Date.parse("2026-03-08T07:30:00Z");
    expect(formatDateInTimezone(dstStart, "America/New_York")).toBe("2026-03-08");
    expect(resolveAppTimezone("Asia/Kolkata")).toBe("Asia/Kolkata");
    expect(() => resolveAppTimezone("Mars/Olympus")).toThrow();
  });
});
