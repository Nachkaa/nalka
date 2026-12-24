import assert from "node:assert/strict";
import { test } from "node:test";

import { listRecentMonths, toParisMonth } from "./months";
import { buildUsageReport, type UsageInput } from "./usage-report";

const now = new Date("2026-12-24T12:00:00Z");
const december = new Date("2026-12-05T12:00:00Z");

const input: UsageInput = {
  adminId: "admin",
  now,
  users: ["admin", "sister", "friend", "stranger", "loner", "invited"].map((id) => ({
    id,
    createdAt: december,
    hasSignedIn: id !== "invited",
  })),
  events: [
    { id: "family", ownerId: "admin", hasSecretSanta: true, isDrawn: true },
    { id: "housewarming", ownerId: "sister", hasSecretSanta: false, isDrawn: false },
    { id: "office", ownerId: "stranger", hasSecretSanta: true, isDrawn: false },
  ].map((event) => ({ ...event, createdAt: december })),
  memberships: [
    { userId: "admin", eventId: "family" },
    { userId: "sister", eventId: "family" },
    { userId: "invited", eventId: "family" },
    { userId: "sister", eventId: "housewarming" },
    { userId: "friend", eventId: "housewarming" },
  ],
};

test("separates the admin's circle from people who came on their own", () => {
  assert.deepEqual(buildUsageReport(input).people, {
    signedIn: 4,
    neverSignedIn: 1,
    directCircle: 1,
    extendedCircle: 1,
    outsideCircle: 2,
  });
});

test("counts events and Secret Santas created by others", () => {
  const report = buildUsageReport(input);
  assert.deepEqual(report.events, {
    total: 3,
    byOthers: 2,
    otherOrganizers: 2,
    outsideCircle: 1,
    shared: 2,
  });
  assert.deepEqual(report.secretSanta, { total: 2, byOthers: 1, drawn: 1 });
  assert.deepEqual(report.months[0], {
    month: "2026-12",
    accounts: 5,
    events: 3,
    eventsByOthers: 2,
    secretSantas: 2,
    secretSantasDrawn: 1,
  });
});

test("never exposes an identifier", () => {
  const serialized = JSON.stringify(buildUsageReport(input));
  for (const id of ["sister", "stranger", "invited", "family", "office"]) {
    assert.ok(!serialized.includes(id));
  }
});

test("handles an empty platform", () => {
  const report = buildUsageReport({ ...input, users: [], events: [], memberships: [] });
  assert.equal(report.people.signedIn, 0);
  assert.equal(report.months.length, 12);
});

test("groups by Paris month and crosses the year boundary", () => {
  assert.equal(toParisMonth(new Date("2026-11-30T23:30:00Z")), "2026-12");
  assert.deepEqual(listRecentMonths(new Date("2027-01-10T12:00:00Z"), 2), ["2027-01", "2026-12"]);
});
