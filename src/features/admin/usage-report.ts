import { toParisMonth, listRecentMonths } from "@/features/admin/months";

export type UsageUser = { id: string; createdAt: Date; hasSignedIn: boolean };
export type UsageEvent = {
  id: string;
  ownerId: string;
  createdAt: Date;
  hasSecretSanta: boolean;
  isDrawn: boolean;
};
export type UsageMembership = { userId: string; eventId: string };

export type UsageInput = {
  adminId: string;
  now: Date;
  users: UsageUser[];
  events: UsageEvent[];
  memberships: UsageMembership[];
};

export type UsageMonth = {
  month: string;
  accounts: number;
  events: number;
  eventsByOthers: number;
  secretSantas: number;
  secretSantasDrawn: number;
};

const MONTHS_SHOWN = 12;

/** Only counts leave this function: no name, email, title or identifier. */
export function buildUsageReport({ adminId, now, users, events, memberships }: UsageInput) {
  const usersByEvent = new Map<string, Set<string>>();
  const eventsByUser = new Map<string, Set<string>>();
  const link = (userId: string, eventId: string) => {
    usersByEvent.set(eventId, (usersByEvent.get(eventId) ?? new Set()).add(userId));
    eventsByUser.set(userId, (eventsByUser.get(userId) ?? new Set()).add(eventId));
  };
  for (const { userId, eventId } of memberships) link(userId, eventId);
  for (const { id, ownerId } of events) link(ownerId, id);

  // 0 = admin, 1 = shares an event with the admin, 2+ = linked through someone else.
  const distance = new Map([[adminId, 0]]);
  const queue = [adminId];
  for (const userId of queue) {
    for (const eventId of eventsByUser.get(userId) ?? []) {
      for (const otherId of usersByEvent.get(eventId) ?? []) {
        if (distance.has(otherId)) continue;
        distance.set(otherId, (distance.get(userId) ?? 0) + 1);
        queue.push(otherId);
      }
    }
  }

  const others = users.filter((user) => user.id !== adminId);
  const signedIn = others.filter((user) => user.hasSignedIn);
  const eventsByOthers = events.filter((event) => event.ownerId !== adminId);
  const secretSantas = events.filter((event) => event.hasSecretSanta);

  const months = new Map<string, UsageMonth>(
    listRecentMonths(now, MONTHS_SHOWN).map((month) => [
      month,
      { month, accounts: 0, events: 0, eventsByOthers: 0, secretSantas: 0, secretSantasDrawn: 0 },
    ]),
  );
  for (const user of others) {
    const row = months.get(toParisMonth(user.createdAt));
    if (row) row.accounts += 1;
  }
  for (const event of events) {
    const row = months.get(toParisMonth(event.createdAt));
    if (!row) continue;
    row.events += 1;
    if (event.ownerId !== adminId) row.eventsByOthers += 1;
    if (event.hasSecretSanta) row.secretSantas += 1;
    if (event.hasSecretSanta && event.isDrawn) row.secretSantasDrawn += 1;
  }

  return {
    people: {
      signedIn: signedIn.length,
      neverSignedIn: others.length - signedIn.length,
      directCircle: signedIn.filter((user) => distance.get(user.id) === 1).length,
      extendedCircle: signedIn.filter((user) => (distance.get(user.id) ?? 0) > 1).length,
      outsideCircle: signedIn.filter((user) => !distance.has(user.id)).length,
    },
    events: {
      total: events.length,
      byOthers: eventsByOthers.length,
      otherOrganizers: new Set(eventsByOthers.map((event) => event.ownerId)).size,
      outsideCircle: events.filter((event) => !distance.has(event.ownerId)).length,
      shared: events.filter((event) => (usersByEvent.get(event.id)?.size ?? 0) > 1).length,
    },
    secretSanta: {
      total: secretSantas.length,
      byOthers: secretSantas.filter((event) => event.ownerId !== adminId).length,
      drawn: secretSantas.filter((event) => event.isDrawn).length,
    },
    months: [...months.values()],
  };
}

export type UsageReport = ReturnType<typeof buildUsageReport>;
