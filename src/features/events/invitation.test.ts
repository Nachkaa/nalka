import assert from "node:assert/strict";
import test from "node:test";

import { buildEventCalendar } from "./calendar";
import { buildInvitationMessage, buildWhatsAppUrl, getDirectionsUrl } from "./share";
import { formatEventDateLong } from "@/lib/dates/format-date";

const event = {
  title: "Crémaillère, chez Camille",
  eventOn: "2027-01-03T00:00:00.000Z",
  eventTime: "19:00",
  location: "12 rue des Lilas, 59000 Lille",
};

test("spells out the weekday and time whatever the server time zone", () => {
  assert.equal(
    formatEventDateLong(event.eventOn, "19:30"),
    "dimanche 3 janvier 2027 à 19\u00a0h\u00a030",
  );
  assert.equal(formatEventDateLong(event.eventOn), "dimanche 3 janvier 2027");
  assert.equal(formatEventDateLong(null, "09:00"), "À 9\u00a0h");
  assert.equal(formatEventDateLong(null), "");
});

test("the shared message answers what, when and where", () => {
  const message = buildInvitationMessage(event);
  assert.match(message, /Crémaillère, chez Camille/);
  assert.match(message, /Quand : dimanche 3 janvier 2027/);
  assert.match(message, /Où : 12 rue des Lilas/);
  assert.doesNotMatch(
    buildInvitationMessage({ ...event, eventOn: null, eventTime: null, location: null }),
    /Quand|Où/,
  );
  const text = new URL(buildWhatsAppUrl(message, "https://nalka.fr/join?code=a")).searchParams.get(
    "text",
  );
  assert.equal(text, `${message}\nhttps://nalka.fr/join?code=a`);
});

test("offers directions for an address, not for a vague place", () => {
  assert.ok(getDirectionsUrl(event.location)?.includes("12%20rue"));
  assert.equal(getDirectionsUrl("À la maison"), null);
  assert.equal(getDirectionsUrl(null), null);
});

test("builds a valid calendar entry with local time and escaped text", () => {
  const base = {
    ...event,
    id: "abc",
    eventOn: new Date(event.eventOn),
    description: "Code 24B ; 3e étage\nÀ bientôt ! " + "é".repeat(100),
    url: "https://nalka.fr/event/x",
  };
  const calendar = buildEventCalendar(base);
  assert.match(calendar, /DTSTART:20270103T190000\r\n/);
  assert.match(calendar, /SUMMARY:Crémaillère\\, chez Camille\r\n/);
  assert.match(calendar.replace(/\r\n /g, ""), /Code 24B \\; 3e étage\\nÀ bientôt/);
  for (const line of calendar.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  assert.match(buildEventCalendar({ ...base, eventTime: null }), /DTSTART;VALUE=DATE:20270103\r\n/);
});
