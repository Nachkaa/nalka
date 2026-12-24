import { EventModuleKey } from "@prisma/client";

import { buildUsageReport } from "@/features/admin/usage-report";
import { prisma } from "@/lib/prisma";

const DAY_MS = 24 * 60 * 60 * 1000;
// Auth.js default: sessions last 30 days and are extended at most once a day while in use.
const SESSION_MAX_AGE_DAYS = 30;

export async function getUsageReport(adminId: string, now = new Date()) {
  const expiresAfter = (activeDays: number) =>
    new Date(now.getTime() + (SESSION_MAX_AGE_DAYS - activeDays) * DAY_MS);
  const activeUsers = (days: number) =>
    prisma.user.count({
      where: { id: { not: adminId }, sessions: { some: { expires: { gt: expiresAfter(days) } } } },
    });

  const [
    users,
    events,
    memberships,
    draws,
    active7Days,
    active30Days,
    gifts,
    potluck,
    polls,
    timeline,
    sharedExpenses,
    providerBudget,
    [abandoned],
  ] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        createdAt: true,
        emailVerified: true,
        _count: { select: { accounts: true, sessions: true } },
      },
    }),
    prisma.event.findMany({
      select: {
        id: true,
        ownerId: true,
        createdAt: true,
        modules: {
          where: { key: EventModuleKey.SECRET_SANTA, enabled: true },
          select: { id: true },
        },
      },
    }),
    prisma.eventMember.findMany({ select: { userId: true, eventId: true } }),
    prisma.secretSantaAssignment.findMany({ distinct: ["eventId"], select: { eventId: true } }),
    activeUsers(7),
    activeUsers(30),
    prisma.event.count({ where: { lists: { some: { items: { some: {} } } } } }),
    prisma.event.count({ where: { bringItems: { some: {} } } }),
    prisma.event.count({ where: { polls: { some: { votes: { some: {} } } } } }),
    prisma.event.count({ where: { timelineMoments: { some: {} } } }),
    prisma.event.count({ where: { sharedExpenses: { some: { deletedAt: null } } } }),
    prisma.event.count({ where: { budget: { lines: { some: {} } } } }),
    // Asked for a sign-in link, never used it, and was not invited by anyone.
    prisma.$queryRaw<{ count: number }[]>`
      SELECT count(DISTINCT lower(v."identifier"))::int AS count
      FROM "VerificationToken" v
      WHERE NOT EXISTS (
        SELECT 1 FROM "User" u WHERE lower(u."email") = lower(v."identifier")
      )`,
  ]);

  const drawnEventIds = new Set(draws.map((draw) => draw.eventId));

  return {
    ...buildUsageReport({
      adminId,
      now,
      users: users.map((user) => ({
        id: user.id,
        createdAt: user.createdAt,
        hasSignedIn:
          user.emailVerified !== null || user._count.accounts > 0 || user._count.sessions > 0,
      })),
      events: events.map((event) => ({
        id: event.id,
        ownerId: event.ownerId,
        createdAt: event.createdAt,
        hasSecretSanta: event.modules.length > 0,
        isDrawn: drawnEventIds.has(event.id),
      })),
      memberships,
    }),
    activity: { active7Days, active30Days, abandonedSignIns: abandoned?.count ?? 0 },
    features: { gifts, potluck, polls, timeline, sharedExpenses, providerBudget },
  };
}
