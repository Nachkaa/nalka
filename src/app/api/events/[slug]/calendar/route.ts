import { getEventAccessContext } from "@/features/events/access";
import { buildEventCalendar } from "@/features/events/calendar";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/seo";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const headers = { "Cache-Control": "private, no-store" };
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Non authentifié" }, { status: 401, headers });

  const { slug } = await params;
  const access = await getEventAccessContext({ slug, userId: user.userId });
  if (!access) return Response.json({ error: "Événement introuvable" }, { status: 404, headers });

  const event = await prisma.event.findUniqueOrThrow({
    where: { id: access.event.id },
    select: {
      id: true,
      title: true,
      description: true,
      location: true,
      eventOn: true,
      eventTime: true,
    },
  });
  if (!event.eventOn) {
    return Response.json({ error: "La date n'est pas encore fixée" }, { status: 404, headers });
  }

  return new Response(
    buildEventCalendar({
      ...event,
      eventOn: event.eventOn,
      url: absoluteUrl(`/event/${access.event.slug}`),
    }),
    {
      headers: {
        ...headers,
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="nalka.ics"',
      },
    },
  );
}
