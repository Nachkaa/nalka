import { cache } from "react";

import { prisma } from "@/lib/prisma";

/**
 * Ce que voit une personne qui a le lien, avant de se connecter. Quiconque a ce lien peut déjà
 * entrer avec une simple adresse e-mail. Si l'accès est limité à des domaines, on ne montre rien
 * de l'événement tant que l'adresse n'est pas vérifiée.
 */
export const getInvitePreview = cache(async (code: string) => {
  const invite = await prisma.inviteToken.findUnique({
    where: { code },
    select: {
      expiresAt: true,
      remainingUses: true,
      event: {
        select: {
          allowedEmailDomains: true,
          title: true,
          description: true,
          eventOn: true,
          eventTime: true,
          location: true,
          owner: { select: { name: true } },
          _count: { select: { memberships: { where: { rsvpStatus: "GOING" } } } },
        },
      },
    },
  });

  if (
    !invite ||
    invite.remainingUses <= 0 ||
    (invite.expiresAt && invite.expiresAt <= new Date())
  ) {
    return null;
  }

  const { allowedEmailDomains, owner, _count, ...details } = invite.event;
  return {
    allowedEmailDomains,
    event:
      allowedEmailDomains.length > 0
        ? null
        : { ...details, hostName: owner.name?.trim() || null, goingCount: _count.memberships },
  };
});
