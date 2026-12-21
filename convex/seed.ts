import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import { addCalendarDays, getServerToday } from "./lib/dates";

/**
 * Idempotent synthetic seed data for local development & demo verification.
 * Uses strictly synthetic non-personal records (no real emails or accounts).
 * Run via: npx convex run seed:seedSyntheticData
 */
export const seedSyntheticData = internalMutation({
  args: {},
  returns: v.object({
    usersCreated: v.number(),
    toolsCreated: v.number(),
    loansCreated: v.number(),
  }),
  handler: async (ctx) => {
    const nowMs = Date.now();
    const { today, timezone } = getServerToday(nowMs);

    const clock = await ctx.db
      .query("appClock")
      .withIndex("by_key", (q) => q.eq("key", "canonical"))
      .unique();
    if (!clock) {
      await ctx.db.insert("appClock", { key: "canonical", today, timezone, updatedAt: nowMs });
    }

    const seedUsers = [
      {
        tokenIdentifier: "https://seed.lendloop.local|seed_maya",
        clerkUserId: "seed_maya",
        recipientRef: "rcpt_seed_maya_0001",
        displayName: "Maya Patel (Demo)",
        role: "user" as const,
        isTrustedLender: true,
      },
      {
        tokenIdentifier: "https://seed.lendloop.local|seed_david",
        clerkUserId: "seed_david",
        recipientRef: "rcpt_seed_david_0002",
        displayName: "David Okafor (Demo)",
        role: "user" as const,
        isTrustedLender: false,
      },
      {
        tokenIdentifier: "https://seed.lendloop.local|seed_elena",
        clerkUserId: "seed_elena",
        recipientRef: "rcpt_seed_elena_0003",
        displayName: "Elena Morales (Demo)",
        role: "user" as const,
        isTrustedLender: true,
      },
    ];

    const userIds: Record<string, Id<"users">> = {};
    let usersCreated = 0;

    for (const u of seedUsers) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_token_identifier", (q) => q.eq("tokenIdentifier", u.tokenIdentifier))
        .unique();
      if (existing) {
        userIds[u.clerkUserId] = existing._id;
      } else {
        userIds[u.clerkUserId] = await ctx.db.insert("users", { ...u, createdAt: nowMs, updatedAt: nowMs });
        usersCreated += 1;
      }
    }

    const seedTools = [
      {
        owner: "seed_maya",
        name: "Cordless Hammer Drill (18V)",
        category: "power_tools" as const,
        condition: "like_new" as const,
        description: "Brushless 18V drill with two batteries, charger, and masonry bit set.",
      },
      {
        owner: "seed_maya",
        name: "Electric Pressure Washer",
        category: "garden" as const,
        condition: "good" as const,
        description: "2000 PSI compact washer ideal for decks, driveways, and siding.",
      },
      {
        owner: "seed_elena",
        name: "4-Person Dome Tent",
        category: "camping" as const,
        condition: "like_new" as const,
        description: "Weatherproof tent with rainfly, footprint, and aluminum stakes.",
      },
      {
        owner: "seed_elena",
        name: "Cast Iron Dutch Oven (6 qt)",
        category: "kitchen" as const,
        condition: "good" as const,
        description: "Enameled Dutch oven great for bread baking, soups, and weekend braises.",
      },
      {
        owner: "seed_david",
        name: "Torque Wrench (1/2 in)",
        category: "automotive" as const,
        condition: "good" as const,
        description: "Click-type calibrated torque wrench, 20–150 ft-lbs, in protective case.",
      },
      {
        owner: "seed_david",
        name: "Folding Banquet Table (6 ft)",
        category: "events" as const,
        condition: "fair" as const,
        description: "Sturdy indoor/outdoor utility table for block parties or garage sales.",
      },
      {
        owner: "seed_maya",
        name: "Orbital Sander (5 in)",
        category: "power_tools" as const,
        condition: "good" as const,
        description: "Variable-speed random orbital sander with dust bag and spare discs.",
      },
      {
        owner: "seed_elena",
        name: "Telescoping Hedge Shears",
        category: "garden" as const,
        condition: "good" as const,
        description: "Extendable steel-blade shears for tall bushes and clean edges.",
      },
      {
        owner: "seed_david",
        name: "Hex & Socket Precision Kit",
        category: "hand_tools" as const,
        condition: "like_new" as const,
        description: "42-piece metric and SAE socket/driver kit for bike and furniture repairs.",
      },
    ];

    const toolIds: Record<string, Id<"tools">> = {};
    let toolsCreated = 0;

    for (const t of seedTools) {
      const ownerId = userIds[t.owner]!;
      const owned = await ctx.db
        .query("tools")
        .withIndex("by_owner_and_archived", (q) => q.eq("ownerId", ownerId).eq("archivedAt", undefined))
        .take(50);
      const found = owned.find((item) => item.name === t.name);
      if (found) {
        toolIds[t.name] = found._id;
      } else {
        const id = await ctx.db.insert("tools", {
          name: t.name,
          category: t.category,
          condition: t.condition,
          description: t.description,
          ownerId,
          createdAt: nowMs,
          updatedAt: nowMs,
        });
        toolIds[t.name] = id;
        toolsCreated += 1;
      }
    }

    let loansCreated = 0;
    const sanderId = toolIds["Orbital Sander (5 in)"]!;
    const washerId = toolIds["Electric Pressure Washer"]!;
    const tentId = toolIds["4-Person Dome Tent"]!;

    // 1. Seed one overdue approved loan so Workflow B & overdue UI are demonstrable.
    const existingSanderLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", sanderId))
      .take(10);
    if (existingSanderLoans.length === 0) {
      await ctx.db.insert("loans", {
        toolId: sanderId,
        toolNameSnapshot: "Orbital Sander (5 in)",
        borrowerId: userIds["seed_david"]!,
        lenderId: userIds["seed_maya"]!,
        startDate: addCalendarDays(today, -7),
        endDate: addCalendarDays(today, -2),
        status: "approved",
        note: "Refinishing our porch bench.",
        decidedAt: nowMs - 7 * 86_400_000,
        version: 2,
        createdAt: nowMs - 8 * 86_400_000,
        updatedAt: nowMs - 7 * 86_400_000,
      });
      loansCreated += 1;
    }

    // 2. Seed one active current loan.
    const existingWasherLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", washerId))
      .take(10);
    if (existingWasherLoans.length === 0) {
      await ctx.db.insert("loans", {
        toolId: washerId,
        toolNameSnapshot: "Electric Pressure Washer",
        borrowerId: userIds["seed_elena"]!,
        lenderId: userIds["seed_maya"]!,
        startDate: today,
        endDate: addCalendarDays(today, 2),
        status: "approved",
        note: "Cleaning back patio stones.",
        decidedAt: nowMs - 86_400_000,
        version: 2,
        createdAt: nowMs - 2 * 86_400_000,
        updatedAt: nowMs - 86_400_000,
      });
      loansCreated += 1;
    }

    // 3. Seed one future approved reservation (tool remains available today!).
    const existingTentLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) => q.eq("toolId", tentId))
      .take(10);
    if (existingTentLoans.length === 0) {
      await ctx.db.insert("loans", {
        toolId: tentId,
        toolNameSnapshot: "4-Person Dome Tent",
        borrowerId: userIds["seed_david"]!,
        lenderId: userIds["seed_elena"]!,
        startDate: addCalendarDays(today, 5),
        endDate: addCalendarDays(today, 7),
        status: "approved",
        note: "Weekend family camping trip.",
        decidedAt: nowMs - 43_200_000,
        version: 2,
        createdAt: nowMs - 86_400_000,
        updatedAt: nowMs - 43_200_000,
      });
      loansCreated += 1;
    }

    return { usersCreated, toolsCreated, loansCreated };
  },
});
