import { EventGiftMode, EventPollStatus, EventPollType } from "@prisma/client";

import type { WhatsNextInput, WhatsNextItem } from "./types";

export function buildWhatsNextItems(input: WhatsNextInput): WhatsNextItem[] {
  const items: WhatsNextItem[] = [];
  const canEdit = input.canEditEvent;

  if (!input.eventDate) {
    items.push({
      key: "date",
      order: 10,
      title: canEdit ? "Fixer la date" : "Date en attente",
      description: canEdit
        ? "Touchez la date en haut de la page pour la fixer ou lancer un vote."
        : "L'organisateur doit encore confirmer la date.",
      status: canEdit ? "todo" : "info",
      statusLabel: canEdit ? "À faire" : "En attente",
      icon: "date",
      targetTab: "overview",
    });
  }

  if (!input.location) {
    items.push({
      key: "location",
      order: 20,
      title: canEdit ? "Définir le lieu" : "Lieu en attente",
      description: canEdit
        ? "Touchez le lieu en haut de la page pour le fixer ou lancer un vote."
        : "Le lieu sera partagé dès qu'il sera confirmé.",
      status: canEdit ? "todo" : "info",
      statusLabel: canEdit ? "À faire" : "En attente",
      icon: "location",
      targetTab: "overview",
    });
  }

  if (canEdit && !input.description) {
    items.push({
      key: "description",
      order: 30,
      title: "Ajouter quelques détails",
      description: "Code d'entrée, étage, parking : ce que vos invités vont vous demander.",
      status: "todo",
      statusLabel: "Conseillé",
      icon: "description",
      targetTab: "overview",
    });
  }

  const openPolls = input.polls.filter(
    (poll) => poll.status === EventPollStatus.OPEN && poll.isActive,
  );

  if (openPolls.length > 0) {
    const schedulePoll = openPolls.find((poll) => poll.type === EventPollType.SCHEDULE);
    const locationPoll = openPolls.find((poll) => poll.type === EventPollType.LOCATION);

    if (schedulePoll) {
      items.push({
        key: "schedule-poll",
        order: 40,
        title: canEdit ? "Suivre le sondage de date" : "Voter pour la date",
        description: canEdit
          ? "Regardez les réponses, puis fixez la meilleure date."
          : "Indiquez les dates qui vous conviennent.",
        status: "info",
        statusLabel: canEdit ? `${schedulePoll.options.length} options` : "Sondage ouvert",
        icon: "poll",
        targetTab: "polls",
        meta: { pollId: schedulePoll.id, pollType: schedulePoll.type },
      });
    }

    if (locationPoll) {
      items.push({
        key: "location-poll",
        order: 41,
        title: canEdit ? "Suivre le sondage de lieu" : "Voter pour le lieu",
        description: canEdit
          ? "Regardez les réponses, puis confirmez le lieu."
          : "Choisissez l'endroit qui vous convient.",
        status: "info",
        statusLabel: canEdit ? `${locationPoll.options.length} options` : "Sondage ouvert",
        icon: "poll",
        targetTab: "polls",
        meta: { pollId: locationPoll.id, pollType: locationPoll.type },
      });
    }
  }

  if (input.modules.gifts && input.giftMode === EventGiftMode.PERSONAL_LISTS) {
    const myItemsCount = input.giftsStats?.myItemsCount ?? 0;
    if (myItemsCount === 0) {
      items.push({
        key: "gifts",
        order: 50,
        title: "Compléter votre liste cadeaux",
        description: "Quelques idées suffisent pour aider les autres à choisir.",
        status: "todo",
        statusLabel: "Liste vide",
        icon: "gifts",
        targetTab: "gifts",
      });
    }
  }

  if (input.modules.potluck) {
    const { totalItems, myClaims, unclaimed } = input.potluckStats ?? {
      totalItems: 0,
      myClaims: 0,
      unclaimed: 0,
    };
    if (canEdit && totalItems === 0) {
      items.push({
        key: "potluck",
        order: 60,
        title: "Lister ce qu'il faut apporter",
        description: "Boissons, dessert, chaises : vos invités se répartissent la liste.",
        status: "todo",
        statusLabel: "À faire",
        icon: "potluck",
        targetTab: "potluck",
      });
    } else if (myClaims === 0 && (totalItems === 0 || unclaimed > 0)) {
      items.push({
        key: "potluck",
        order: 60,
        title: "Dire ce que vous apportez",
        description:
          unclaimed > 0
            ? `Il manque encore ${unclaimed} chose${unclaimed > 1 ? "s" : ""} sur la liste.`
            : "Proposez quelque chose, les autres verront ce qui est déjà pris.",
        status: "todo",
        statusLabel: "À choisir",
        icon: "potluck",
        targetTab: "potluck",
      });
    }
  }

  return items.sort((a, b) => a.order - b.order);
}
