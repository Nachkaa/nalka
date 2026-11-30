"use server";

import { getEventDraftLoginUrl } from "@/features/events/event-draft-navigation";
import { createEventDraft } from "@/features/events/server/event-draft";
import { limit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/req";

export async function saveAnonymousEventDraft(formData: FormData, inviteGroup = false) {
  const ip = await getClientIp();
  await limit({ key: `event:draft:ip:${ip}`, max: 30, windowMs: 60 * 60_000 });

  const token = await createEventDraft(formData);
  return { loginUrl: getEventDraftLoginUrl(token, inviteGroup) };
}
