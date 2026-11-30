"use server";

import { createEvent } from "@/app/(app)/event/actions";
import { auth } from "@/auth";
import { EventDetailsSchema } from "@/domain/events";
import { saveAnonymousEventDraft } from "@/features/events/event-draft-actions";
import { getEventCreationDestination } from "@/features/events/event-draft-navigation";
import { redirect } from "next/navigation";

export async function createQuickSecretSanta(_previousError: string, formData: FormData) {
  const details = EventDetailsSchema.safeParse({ title: formData.get("title") ?? "" });
  if (!details.success) return details.error.issues[0].message;

  const eventForm = new FormData();
  eventForm.set("title", details.data.title);
  eventForm.set("schedule.mode", "TBD");
  eventForm.set("location.mode", "TBD");
  eventForm.set("modules.secretSantaEnabled", "on");
  eventForm.set("modules.giftsEnabled", "on");
  eventForm.set("giftMode", "PERSONAL_LISTS");
  eventForm.set("rules.isNoSpoil", "on");
  eventForm.set("rules.isAnonReservations", "on");

  let destination: string;
  try {
    const session = await auth();
    if (session?.user) {
      const { slug } = await createEvent(eventForm);
      destination = getEventCreationDestination(slug, true);
    } else {
      const { loginUrl } = await saveAnonymousEventDraft(eventForm, true);
      destination = loginUrl;
    }
  } catch {
    return "Impossible de préparer votre Secret Santa pour le moment. Réessayez.";
  }

  redirect(destination);
}
