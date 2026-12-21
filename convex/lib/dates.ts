import { appError } from "./errors";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Validates IANA timezone string cleanly (supports fractional UTC offsets like Asia/Kolkata). */
export function resolveAppTimezone(raw?: string): string {
  const candidate = (raw ?? "UTC").trim() || "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate });
    return candidate;
  } catch {
    throw appError("INTERNAL_ERROR", `Invalid APP_TIMEZONE configuration: ${candidate}`);
  }
}

/**
 * Formats an instant as canonical YYYY-MM-DD in the given IANA timezone using formatToParts
 * so output never depends on locale-specific date string ordering.
 */
export function formatDateInTimezone(instantMs: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(instantMs));

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  if (!year || !month || !day) {
    throw appError("INTERNAL_ERROR", "Failed to format canonical date.");
  }
  return `${year}-${month}-${day}`;
}

export function getServerToday(instantMs: number = Date.now()): { today: string; timezone: string } {
  const timezone = resolveAppTimezone(process.env.APP_TIMEZONE);
  return { today: formatDateInTimezone(instantMs, timezone), timezone };
}

/** Strict ISO YYYY-MM-DD check rejecting impossible calendar dates (e.g., 2026-02-29, 2026-04-31). */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function isoToUtcMidnightMs(isoDate: string): number {
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) {
    throw appError("VALIDATION_ERROR", `Invalid date format: ${isoDate}`, "date");
  }
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Inclusive calendar days between startDate and endDate (e.g., May 10..May 10 = 1). */
export function inclusiveCalendarDays(startDate: string, endDate: string): number {
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    throw appError("VALIDATION_ERROR", "Dates must be valid YYYY-MM-DD calendar dates.");
  }
  return Math.round((isoToUtcMidnightMs(endDate) - isoToUtcMidnightMs(startDate)) / MS_PER_DAY) + 1;
}

export function addCalendarDays(isoDate: string, days: number): string {
  if (!isValidIsoDate(isoDate)) {
    throw appError("VALIDATION_ERROR", "Invalid calendar date.");
  }
  const shifted = new Date(isoToUtcMidnightMs(isoDate) + days * MS_PER_DAY);
  const y = String(shifted.getUTCFullYear()).padStart(4, "0");
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Inclusive interval overlap: [aStart, aEnd] overlaps [bStart, bEnd] iff aStart <= bEnd && bStart <= aEnd. */
export function datesOverlapInclusive(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}
