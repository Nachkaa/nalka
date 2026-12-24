export function getEventCreationDestination(slug: string, inviteGroup: boolean) {
  return inviteGroup
    ? `/event/${slug}/participants?created=secret-santa`
    : `/event/${slug}?inviter=nouveau`;
}

export function getEventDraftLoginUrl(token: string, inviteGroup = false) {
  const claimParams = new URLSearchParams({ draft: token });
  if (inviteGroup) claimParams.set("next", "invite-group");

  const loginParams = new URLSearchParams({
    from: `/event/new/claim?${claimParams}`,
    intent: "create-event",
  });

  return `/login?${loginParams}`;
}
