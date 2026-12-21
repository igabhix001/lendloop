import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// 15-minute interval ensures fractional UTC offsets (e.g., +05:30, +05:45) roll over within <= 15m.
crons.interval(
  "sync canonical clock and expire stale pending",
  { minutes: 15 },
  internal.clock.syncClockAndMaintainDayBoundary,
);

crons.interval("sweep webhook outbox leases", { minutes: 15 }, internal.outbox.sweepOutbox);

crons.interval("sweep reminder leases", { minutes: 15 }, internal.reminders.sweepReminders);

crons.daily(
  "cleanup expired replay nonces",
  { hourUTC: 3, minuteUTC: 30 },
  internal.outbox.cleanupReplayNonces,
);

export default crons;
