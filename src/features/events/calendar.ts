type CalendarEvent = {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  eventOn: Date;
  eventTime?: string | null;
  url: string;
};

function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
}

/** RFC 5545 : 75 octets maximum par ligne, sans couper un caractère accentué. */
function foldLine(line: string) {
  const chunks: string[] = [];
  let current = "";
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 73) {
      chunks.push(current);
      current = "";
    }
    current += char;
  }
  chunks.push(current);
  return chunks.join("\r\n ");
}

export function buildEventCalendar(event: CalendarEvent, now = new Date()) {
  const day = event.eventOn.toISOString().slice(0, 10).replace(/-/g, "");
  const time = /^(\d{2}):(\d{2})$/.exec(event.eventTime ?? "");
  // Heure « flottante » : 19 h reste 19 h, l'heure du lieu de l'événement.
  const start = time ? `DTSTART:${day}T${time[1]}${time[2]}00` : `DTSTART;VALUE=DATE:${day}`;
  const description = [event.description, event.url].filter(Boolean).join("\n\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nalka//Evenement//FR",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@nalka.fr`,
    `DTSTAMP:${now
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "")}`,
    start,
    ...(time ? ["DURATION:PT3H"] : []),
    `SUMMARY:${escapeText(event.title)}`,
    ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${event.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(foldLine)
    .join("\r\n");
}
