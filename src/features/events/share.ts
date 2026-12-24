import { formatEventDateLong } from "@/lib/dates/format-date";

type ShareableEvent = {
  title: string;
  eventOn: string | null;
  eventTime: string | null;
  location: string | null;
};

/** Le message collé dans WhatsApp doit se suffire à lui-même : quoi, quand, où. */
export function buildInvitationMessage(event: ShareableEvent) {
  const when = formatEventDateLong(event.eventOn, event.eventTime);
  const details = [
    when ? `Quand : ${when}` : null,
    event.location ? `Où : ${event.location}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [`Vous êtes invités : ${event.title}`, details, "Dites-moi si vous venez ici :"]
    .filter(Boolean)
    .join("\n");
}

export function buildWhatsAppUrl(message: string, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`;
}

/** « À la maison » n'est pas une adresse : on ne propose l'itinéraire que s'il y a un numéro. */
export function getDirectionsUrl(location?: string | null) {
  const value = location?.trim() ?? "";
  if (!/\d/.test(value)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value)}`;
}
