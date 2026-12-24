// Prints aggregate usage from the production database. See docs/admin-console.md.
//   node usage.mjs <your-nalka-email>                 read-only report
//   node usage.mjs <your-nalka-email> --grant-console also opens /admin to that account
import { createRequire } from "node:module";
import path from "node:path";

const [email, flag] = process.argv.slice(2);
if (!email?.includes("@") || (flag && flag !== "--grant-console")) {
  console.error("Usage: node usage.mjs <ton-email-nalka> [--grant-console]");
  process.exit(1);
}
const appDir = process.env.NALKA_APP_DIR ?? "/home/deploy/app/nalka-deploy/current";
const { PrismaClient } = createRequire(path.join(appDir, "package.json"))("@prisma/client");
const prisma = new PrismaClient({ log: [] });

try {
  const admin = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (!admin) {
    console.error(
      "Aucun compte Nalka avec cette adresse. Essaie celle avec laquelle tu te connectes.",
    );
    process.exitCode = 1;
  } else {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const [totals] = await tx.$queryRaw`
        WITH RECURSIVE link AS (
          SELECT "userId", "eventId" FROM "EventMember"
          UNION SELECT "ownerId", "id" FROM "Event"
        ), circle AS (
          SELECT ${admin.id}::text AS "userId"
          UNION
          SELECT other."userId" FROM circle
          JOIN link mine ON mine."userId" = circle."userId"
          JOIN link other ON other."eventId" = mine."eventId"
        ), person AS (
          SELECT u."id",
            u."emailVerified" IS NOT NULL
              OR EXISTS (SELECT 1 FROM "Account" a WHERE a."userId" = u."id")
              OR EXISTS (SELECT 1 FROM "Session" s WHERE s."userId" = u."id") AS signed_in,
            u."id" IN (SELECT "userId" FROM circle) AS in_circle
          FROM "User" u WHERE u."id" <> ${admin.id}
        ), santa AS (
          SELECT e.*, EXISTS (
            SELECT 1 FROM "SecretSantaAssignment" x WHERE x."eventId" = e."id"
          ) AS drawn
          FROM "Event" e JOIN "EventModule" m ON m."eventId" = e."id"
          WHERE m."key" = 'SECRET_SANTA' AND m."enabled"
        )
        SELECT
          (SELECT count(*)::int FROM person WHERE signed_in AND NOT in_circle)
            AS "Personnes connectées hors de ton entourage",
          (SELECT count(*)::int FROM person WHERE signed_in AND in_circle)
            AS "Personnes connectées de ton entourage",
          (SELECT count(*)::int FROM person WHERE NOT signed_in)
            AS "Personnes invitées, jamais connectées",
          (SELECT count(*)::int FROM "Event") AS "Événements",
          (SELECT count(*)::int FROM "Event" WHERE "ownerId" <> ${admin.id})
            AS "Événements créés par d'autres que toi",
          (SELECT count(*)::int FROM "Event"
            WHERE "ownerId" NOT IN (SELECT "userId" FROM circle))
            AS "Événements créés hors de ton entourage",
          (SELECT count(*)::int FROM santa) AS "Secret Santa",
          (SELECT count(*)::int FROM santa WHERE drawn) AS "Secret Santa avec tirage",
          (SELECT count(*)::int FROM santa WHERE "createdAt" >= '2026-11-27'
            AND "ownerId" <> ${admin.id})
            AS "Secret Santa créés par d'autres depuis la promo (27/11/2026)"`;
      for (const [label, value] of Object.entries(totals)) console.log(`${label} : ${value}`);
    });

    if (flag === "--grant-console") {
      await prisma.user.update({ where: { id: admin.id }, data: { isAdmin: true } });
      console.log("\nConsole ouverte pour ton compte : https://nalka.fr/admin (une fois déployée)");
    }
  }
} finally {
  await prisma.$disconnect();
}
