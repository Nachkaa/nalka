// FILE: src/app/join/page.tsx
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { acceptInvite } from "@/features/events/actions/invite";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Metadata } from "next";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { InlineMagicLink } from "@/features/auth/inline-magic-link";
import { getAuthEntryUrl } from "@/features/auth/routes";
import { EventEmailDomainError } from "@/features/events/email-domain-policy";
import { getInvitePreview } from "@/features/events/server/invite-preview";
import { InvitationForm } from "@/features/events/components/InvitationForm";
import { JoinWithAnotherEmail } from "@/features/events/components/JoinWithAnotherEmail";
import { getDirectionsUrl } from "@/features/events/share";
import { capitalizeFirst, formatEventDateLong } from "@/lib/dates/format-date";
import { noIndexMetadata } from "@/lib/seo";

type Search = { code?: string; rsvp?: string };

const JOIN_ERRORS: Record<string, string> = {
  "Invalid link": "Ce lien d’invitation n’existe pas ou a été mal copié.",
  "Link expired": "Ce lien d’invitation a expiré.",
  "Link already used": "Toutes les places prévues par ce lien ont été prises.",
  "Event is full": "L’événement a atteint son nombre maximal de participants.",
};

/** L'aperçu affiché par WhatsApp : l'invitation, pas une publicité pour Nalka. */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Search>;
}): Promise<Metadata> {
  const { code } = await searchParams;
  const event = code ? (await getInvitePreview(code))?.event : null;
  if (!event) return { ...noIndexMetadata, title: "Invitation" };

  const when = formatEventDateLong(event.eventOn, event.eventTime);
  const description = [
    when ? `${capitalizeFirst(when)}.` : null,
    event.hostName ? `${event.hostName} vous invite.` : null,
    "Dites si vous venez.",
  ]
    .filter(Boolean)
    .join(" ");
  const images = ["/images/homepage/welcome-home.webp"];
  return {
    ...noIndexMetadata,
    title: event.title,
    description,
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: "Nalka",
      title: event.title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title: event.title, description, images },
  };
}

function getErrorMessage(e: unknown) {
  if (e && typeof e === "object" && "message" in e) {
    const m = (e as { message?: unknown }).message;
    if (typeof m === "string" && m !== "NEXT_REDIRECT" && JOIN_ERRORS[m]) return JOIN_ERRORS[m];
  }
  return "Impossible de rejoindre l’événement";
}

function isNextRedirect(e: unknown) {
  if (!e || typeof e !== "object") return false;
  const digest = (e as { digest?: unknown }).digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

export default async function JoinPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { code, rsvp } = await searchParams;
  if (!code) redirect("/");

  const session = await auth();

  if (!session?.user?.email) {
    const from = `/join?code=${encodeURIComponent(code)}`;
    const preview = await getInvitePreview(code);
    if (!preview) {
      return (
        <section className="container mx-auto max-w-md px-4 py-10">
          <Card>
            <CardHeader>
              <CardTitle>Invitation indisponible</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Ce lien est invalide, expiré ou déjà utilisé. Demandez un nouveau lien à
                l’organisateur.
              </p>
            </CardContent>
          </Card>
        </section>
      );
    }
    if (preview.event) {
      const { event } = preview;
      const when = formatEventDateLong(event.eventOn, event.eventTime);
      const directionsUrl = getDirectionsUrl(event.location);
      return (
        <section className="mx-auto max-w-lg px-4 py-6 sm:py-10">
          <div className="space-y-2">
            <p className="text-muted-foreground">
              {event.hostName ? `${event.hostName} vous invite` : "Vous êtes invités"}
            </p>
            <h1 className="text-3xl leading-tight font-semibold text-balance break-words">
              {event.title}
            </h1>
          </div>

          <ul className="mt-5 space-y-3">
            <li className="flex gap-3">
              <CalendarDays className="text-primary mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span className="font-medium">
                {when ? capitalizeFirst(when) : "Date à définir ensemble"}
              </span>
            </li>
            <li className="flex gap-3">
              <MapPin className="text-primary mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 font-medium break-words">
                {event.location ?? "Lieu à définir"}
                {directionsUrl ? (
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary ml-2 text-sm whitespace-nowrap underline underline-offset-4"
                  >
                    Itinéraire
                  </a>
                ) : null}
              </span>
            </li>
            {event.goingCount > 1 ? (
              <li className="flex gap-3">
                <Users className="text-primary mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <span>{event.goingCount} personnes viennent déjà</span>
              </li>
            ) : null}
          </ul>

          {event.description ? (
            <p className="text-muted-foreground mt-5 leading-relaxed break-words whitespace-pre-wrap">
              {event.description}
            </p>
          ) : null}

          <div className="bg-card mt-6 rounded-2xl border p-5 shadow-sm">
            <InvitationForm
              code={code}
              googleEnabled={Boolean(process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID)}
            />
          </div>
        </section>
      );
    }
    return (
      <section className="container mx-auto max-w-md px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Rejoindre l’événement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm">
              Entrez votre e-mail pour recevoir un lien de connexion. Vous reviendrez ici pour
              accepter l’invitation.
            </p>
            {preview.allowedEmailDomains.length > 0 ? (
              <div className="bg-muted space-y-2 rounded-lg p-3 text-sm">
                <p className="font-medium">Utilisez votre adresse professionnelle</p>
                <p className="text-muted-foreground break-words">
                  Domaines autorisés :{" "}
                  {preview.allowedEmailDomains.map((domain) => `@${domain}`).join(", ")}. La
                  vérification par e-mail est obligatoire. Les invitations nominatives de
                  l’organisateur peuvent faire exception.
                </p>
              </div>
            ) : null}
            <InlineMagicLink redirectTo={from} />
            <p className="text-muted-foreground text-xs">
              Déjà un compte ?{" "}
              <Link className="underline underline-offset-4" href={getAuthEntryUrl(from)}>
                Se connecter
              </Link>
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  try {
    const res = await acceptInvite(code, rsvp);
    redirect(`/event/${res.slug}`);
  } catch (e: unknown) {
    if (isNextRedirect(e)) throw e;

    const msg = e instanceof EventEmailDomainError ? e.message : getErrorMessage(e);
    if (e instanceof EventEmailDomainError) {
      return (
        <section className="container mx-auto max-w-md px-4 py-10">
          <Card>
            <CardHeader>
              <CardTitle>Une adresse professionnelle est nécessaire</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p role="alert" className="text-sm">
                {msg}
              </p>
              <p className="text-muted-foreground text-sm break-words">
                Adresse connectée : {session.user.email}
              </p>
              <JoinWithAnotherEmail code={code} />
              <p className="text-muted-foreground text-sm">
                Vous êtes un intervenant externe ? Demandez une invitation nominative à
                l’organisateur.
              </p>
            </CardContent>
          </Card>
        </section>
      );
    }

    return (
      <section className="container mx-auto max-w-md px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Impossible d’entrer avec ce lien</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">{msg} Demandez un nouveau lien à l’organisateur.</p>
            <Link
              href="/event"
              className="bg-primary text-primary-foreground inline-flex h-11 items-center justify-center rounded-md px-4 text-sm font-medium"
            >
              Voir mes événements
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }
}
