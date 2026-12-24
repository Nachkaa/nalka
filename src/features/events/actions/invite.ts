// FILE: src/features/events/actions/invite.ts
// CHANGE ONLY THIS FILE: relax auth (owner allowed) + accept id or slug

"use server";

import { auth } from "@/auth";
import { assertEmailDomainAccess } from "@/features/events/email-domain-policy";
import { ensureGiftListForJoinedMember } from "@/features/gifts/server/lifecycle";
import { prisma } from "@/lib/prisma";
import { EventGiftMode, EventModuleKey, EventRsvpStatus } from "@prisma/client";
import { randomBytes } from "crypto";

const TOKEN_WINDOW_MIN = 15;
const TOKENS_PER_WINDOW_MAX = 30;

function appBaseUrl() {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

// Typed error helper (no `any`)
type HttpError = Error & { status?: number };
function httpError(message: string, status: number): HttpError {
  const err: HttpError = new Error(message);
  err.status = status;
  return err;
}

// helper: resolve event by id or slug
async function resolveEvent(ref: string) {
  // try by id then by slug
  const byId = await prisma.event.findUnique({
    where: { id: ref },
    select: {
      id: true,
      slug: true,
      ownerId: true,
      memberLimit: true,
      memberships: { select: { id: true } },
    },
  });
  if (byId) return byId;

  const bySlug = await prisma.event.findUnique({
    where: { slug: ref },
    select: {
      id: true,
      slug: true,
      ownerId: true,
      memberLimit: true,
      memberships: { select: { id: true } },
    },
  });
  return bySlug;
}

export async function createInviteToken(
  eventRef: string,
  opts?: { uses?: number | "group"; ttlMinutes?: number },
) {
  const session = await auth();
  if (!session?.user?.email) throw new Error("Unauthorized");
  const me = await prisma.user.findUnique({ where: { email: session.user.email } });
  if (!me) throw new Error("Unauthorized");

  const event = await resolveEvent(eventRef);
  if (!event) throw new Error("Not found");

  // allow if owner OR admin
  const isOwner = event.ownerId === me.id;
  let isAdmin = false;
  if (!isOwner) {
    const membership = await prisma.eventMember.findUnique({
      where: { userId_eventId: { userId: me.id, eventId: event.id } },
      select: { role: true },
    });
    isAdmin = !!membership && ["OWNER", "ADMIN"].includes(membership.role);
  }
  if (!isOwner && !isAdmin) {
    throw httpError("Forbidden", 403);
  }

  // rate limit: tokens created by this user for this event in last window
  const since = new Date(Date.now() - TOKEN_WINDOW_MIN * 60 * 1000);
  const recent = await prisma.inviteToken.count({
    where: { eventId: event.id, createdById: me.id, createdAt: { gt: since } },
  });
  if (recent >= TOKENS_PER_WINDOW_MAX) {
    throw httpError("Too many invites created. Try later.", 429);
  }

  const remainingCapacity = Math.max(0, (event.memberLimit ?? 50) - event.memberships.length);
  if (remainingCapacity <= 0) {
    throw httpError("Event is full", 409);
  }

  const requestedUses =
    opts?.uses === "group" ? remainingCapacity : Math.max(1, Math.trunc(opts?.uses ?? 1));
  const allowedUses = Math.min(requestedUses, remainingCapacity);

  const code = randomBytes(16).toString("base64url");
  const expiresAt = opts?.ttlMinutes ? new Date(Date.now() + opts.ttlMinutes * 60 * 1000) : null;

  const token = await prisma.inviteToken.create({
    data: {
      eventId: event.id,
      code,
      remainingUses: allowedUses,
      expiresAt,
      createdById: me.id,
    },
    select: { code: true, expiresAt: true, remainingUses: true },
  });

  const url = `${appBaseUrl()}/join?code=${token.code}`;
  return {
    url,
    expiresAt: token.expiresAt,
    remainingUses: token.remainingUses,
    slug: event.slug,
  };
}

/** La réponse choisie avant la connexion n'est prise en compte qu'à l'arrivée dans l'événement. */
export async function acceptInvite(code: string, rsvp?: string) {
  const answer =
    rsvp === EventRsvpStatus.GOING ||
    rsvp === EventRsvpStatus.MAYBE ||
    rsvp === EventRsvpStatus.NOT_GOING
      ? rsvp
      : null;

  const session = await auth();
  if (!session?.user?.email) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }

  const token = await prisma.inviteToken.findUnique({
    where: { code },
    include: {
      event: {
        select: {
          id: true,
          slug: true,
          memberLimit: true,
          giftMode: true,
          modules: {
            where: { key: EventModuleKey.GIFTS },
            select: { enabled: true },
            take: 1,
          },
        },
      },
    },
  });

  if (!token) {
    throw Object.assign(new Error("Invalid link"), { status: 404 });
  }
  if (token.expiresAt && token.expiresAt < new Date()) {
    throw Object.assign(new Error("Link expired"), { status: 410 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });
  if (!user) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1) Déjà membre ?
    const existing = await tx.eventMember.findUnique({
      where: {
        userId_eventId: {
          userId: user.id,
          eventId: token.eventId,
        },
      },
      select: { id: true, eventId: true },
    });

    let joinedNow = false;

    if (!existing) {
      if (token.remainingUses <= 0) {
        throw httpError("Link already used", 409);
      }

      // Read the current policy: changing settings also protects links already shared.
      const eventAccess = await tx.event.findUniqueOrThrow({
        where: { id: token.eventId },
        select: { allowedEmailDomains: true },
      });
      assertEmailDomainAccess(user, eventAccess.allowedEmailDomains);

      // 2) Vérif capacité uniquement si on rejoint maintenant
      const limit = token.event.memberLimit ?? 50;
      const count = await tx.eventMember.count({
        where: { eventId: token.eventId },
      });
      if (count >= limit) {
        throw Object.assign(new Error("Event is full"), { status: 409 });
      }

      const consumed = await tx.inviteToken.updateMany({
        where: { code: token.code, remainingUses: { gt: 0 } },
        data: { remainingUses: { decrement: 1 } },
      });
      if (consumed.count !== 1) throw httpError("Link already used", 409);

      await tx.eventMember.create({
        data: {
          userId: user.id,
          eventId: token.eventId,
          role: "MEMBER",
          ...(answer ? { rsvpStatus: answer, rsvpRespondedAt: new Date() } : {}),
        },
      });

      joinedNow = true;
    }

    // 4) Si l’event a des cadeaux en mode listes perso / secret santa,
    //    on garantit la GiftList perso du user (ownerId = user.id)
    if (
      joinedNow &&
      token.event.modules[0]?.enabled === true &&
      token.event.giftMode === EventGiftMode.PERSONAL_LISTS
    ) {
      await ensureGiftListForJoinedMember(tx, {
        eventId: token.eventId,
        userId: user.id,
      });
    }

    return { joinedNow };
  });

  return { joined: result.joinedNow, slug: token.event.slug };
}
