import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const baseUrl = (process.env.NEXTAUTH_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const suffix = randomUUID().slice(0, 8);
const slug = `ci-invitation-${suffix}`;
const people = ["owner", "first", "second", "stranger"].map((role) => ({
  role,
  email: `ci-invitation-${role}-${suffix}@nalka.local`,
  session: randomUUID(),
}));
const sessionOf = (role: string) => people.find((person) => person.role === role)!.session;

function get(path: string, session?: string) {
  return fetch(`${baseUrl}${path}`, {
    redirect: "manual",
    headers: session ? { cookie: `next-auth.session-token=${session}` } : undefined,
  });
}

async function main() {
  const users = new Map<string, string>();
  for (const { role, email, session } of people) {
    const user = await prisma.user.create({
      data: {
        email,
        name: `CI ${role}`,
        emailVerified: new Date(),
        sessions: { create: { sessionToken: session, expires: new Date(Date.now() + 3_600_000) } },
      },
    });
    users.set(role, user.id);
  }

  const ownerId = users.get("owner")!;
  const event = await prisma.event.create({
    data: {
      ownerId,
      slug,
      title: `Crémaillère ${suffix}`,
      eventOn: new Date("2030-01-05T00:00:00.000Z"),
      eventTime: "19:30",
      location: `12 rue ${suffix}`,
      memberships: { create: { userId: ownerId, role: "OWNER", rsvpStatus: "GOING" } },
    },
  });
  const code = randomUUID();
  await prisma.inviteToken.create({
    data: { eventId: event.id, code, remainingUses: 49, createdById: ownerId },
  });
  const joinPath = `/join?code=${code}`;

  // Avant de se connecter, l'invité voit de quoi il s'agit, et WhatsApp aussi.
  const preview = await (await get(joinPath)).text();
  for (const expected of [event.title, "samedi 5 janvier 2030", event.location!, "Vous venez"]) {
    assert.ok(
      preview.toLowerCase().includes(expected.toLowerCase()),
      `Invitation must show ${expected}`,
    );
  }
  assert.match(preview, new RegExp(`property="og:title" content="${event.title}"`));

  // Le même lien fait entrer plusieurs personnes, et garde la réponse choisie.
  for (const [role, answer] of [
    ["first", "GOING"],
    ["second", "NOT_GOING"],
  ]) {
    const joined = await get(`${joinPath}&rsvp=${answer}`, sessionOf(role));
    assert.equal(new URL(joined.headers.get("location")!, baseUrl).pathname, `/event/${slug}`);
    const membership = await prisma.eventMember.findUniqueOrThrow({
      where: { userId_eventId: { userId: users.get(role)!, eventId: event.id } },
    });
    assert.equal(membership.rsvpStatus, answer);
    assert.equal(membership.role, "MEMBER");
  }

  // Rouvrir le lien ne doit jamais écraser la réponse d'un membre.
  await get(`${joinPath}&rsvp=NOT_GOING`, sessionOf("first"));
  const unchanged = await prisma.eventMember.findUniqueOrThrow({
    where: { userId_eventId: { userId: users.get("first")!, eventId: event.id } },
  });
  assert.equal(unchanged.rsvpStatus, "GOING");

  // L'adresse de la page, copiée à la main : destination gardée, aucun détail divulgué.
  const signedOut = new URL((await get(`/event/${slug}`)).headers.get("location")!, baseUrl);
  assert.equal(signedOut.searchParams.get("from"), `/event/${slug}`);
  const stranger = await get(`/event/${slug}`, sessionOf("stranger"));
  assert.equal(stranger.status, 200);
  const strangerHtml = await stranger.text();
  assert.ok(strangerHtml.includes("pas accès à cet événement"));
  assert.ok(!strangerHtml.includes(event.title) && !strangerHtml.includes(event.location!));

  const calendarPath = `/api/events/${slug}/calendar`;
  assert.equal((await get(calendarPath)).status, 401);
  assert.equal((await get(calendarPath, sessionOf("stranger"))).status, 404);
  assert.match(await (await get(calendarPath, sessionOf("first"))).text(), /DTSTART:20300105T193000/);

  // Un accès limité à des domaines ne montre rien avant la vérification de l'adresse.
  await prisma.event.update({
    where: { id: event.id },
    data: { allowedEmailDomains: ["example.org"] },
  });
  const restricted = await (await get(joinPath)).text();
  assert.ok(!restricted.includes(event.title) && !restricted.includes(event.location!));
  console.log("Invitation smoke passed.");
}

main()
  .finally(async () => {
    await prisma.user.deleteMany({ where: { email: { in: people.map(({ email }) => email) } } });
    await prisma.$disconnect();
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
