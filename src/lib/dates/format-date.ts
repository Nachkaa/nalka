// src/lib/dates/format-date.ts
export function formatIsoToFrenchDate(dateLike?: string | Date | null) {
  if (!dateLike || (dateLike instanceof Date && Number.isNaN(dateLike.getTime()))) return "";
  const iso = typeof dateLike === "string" ? dateLike : dateLike.toISOString();
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.slice(0, 10));
  return parts ? `${parts[3]}/${parts[2]}/${parts[1]}` : "";
}

export function formatIsoToFrenchDayMonth(isoLike: string) {
  const iso = (isoLike ?? "").slice(0, 10); // accepte "YYYY-MM-DD" ou "YYYY-MM-DDTHH..."
  const [y, m, d] = iso.split("-").map(Number);

  if (!y || !m || !d) return ""; // ou retourne isoLike si tu préfères

  const dt = new Date(Date.UTC(y, m - 1, d));

  const s = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(dt);

  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatEventDateTime(dateLike?: string | Date | null, time?: string | null) {
  const dateLabel = formatIsoToFrenchDate(dateLike);
  const t = typeof time === "string" ? time.trim() : "";

  if (dateLabel && t) return `${dateLabel} · ${t}`;
  if (dateLabel) return dateLabel;
  if (t) return t;
  return "";
}

/** « 19 h » ou « 19 h 30 », comme on l'écrit dans une invitation. */
export function formatEventTime(time?: string | null) {
  const parts = /^(\d{2}):(\d{2})$/.exec((time ?? "").trim());
  if (!parts) return "";
  const hours = String(Number(parts[1]));
  return parts[2] === "00" ? `${hours}\u00a0h` : `${hours}\u00a0h\u00a0${parts[2]}`;
}

/** « samedi 3 janvier 2027 à 19 h » : le jour de la semaine évite l'erreur de date. */
export function formatEventDateLong(dateLike?: string | Date | null, time?: string | null) {
  const timeLabel = formatEventTime(time);
  const iso = dateLike instanceof Date ? dateLike.toISOString() : (dateLike ?? "");
  const date = new Date(`${iso.slice(0, 10)}T00:00:00.000Z`);
  if (!iso || Number.isNaN(date.getTime())) return timeLabel ? `À ${timeLabel}` : "";

  const label = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return timeLabel ? `${label} à ${timeLabel}` : label;
}

export function capitalizeFirst(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
