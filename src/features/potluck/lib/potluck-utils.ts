export function formatBringerName(
  user: { name?: string | null; email?: string | null } | null | undefined,
  isCurrentUser: boolean,
): string {
  if (isCurrentUser) return "Moi";

  if (!user) return "Participant";

  return user.name || user.email?.split("@")[0] || "Participant";
}
