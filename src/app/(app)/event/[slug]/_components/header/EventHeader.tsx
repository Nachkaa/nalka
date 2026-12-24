// src/app/(app)/event/[slug]/_components/header/EventHeader.tsx
"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { EventPollVM } from "@/features/polls/types";
import { getDirectionsUrl } from "@/features/events/share";
import { capitalizeFirst, formatEventDateLong } from "@/lib/dates/format-date";
import type {
  EventGiftMode,
  EventLocationMode,
  EventMemberRole,
  EventRsvpStatus,
  EventScheduleMode,
} from "@prisma/client";
import { ArrowLeft, Calendar, CalendarPlus, MapPin, Navigation } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { DateSetupEntryPoint } from "./DateSetupEntryPoint";
import { EventHeaderActions } from "./EventHeaderActions";
import { LocationSetupEntryPoint } from "./LocationSetupEntryPoint";
import { ParticipantsSummary } from "./ParticipantsSummary";

type EventHeaderEvent = {
  id: string;
  slug: string;
  title: string;
  description: string | null;

  eventOn: string | null;
  eventTime: string | null;
  location: string | null;

  scheduleMode: EventScheduleMode;
  locationMode: EventLocationMode;

  colorHex: string;

  giftMode: EventGiftMode;
  isNoSpoil: boolean;
  isAnonReservations: boolean;
  isSecondHandOk: boolean;
  isHandmadeOk: boolean;
  budgetCapCents: number | null;

  hasBringSection: boolean;
  allowAccountlessParticipants: boolean;
  rsvpRequired: boolean;
};

type Participant = {
  id: string;
  name: string | null;
  email: string | null;
  imageUrl: string | null;
  rsvpStatus: EventRsvpStatus;
  role?: EventMemberRole | null;
};

type RsvpSummary = {
  going: number;
  maybe: number;
  notGoing: number;
  pending: number;
};

type Props = {
  event: EventHeaderEvent;
  slug: string;
  schedulePollOpen?: EventPollVM | null;
  locationPollOpen?: EventPollVM | null;
  meId: string;

  isAdmin: boolean;
  canEditEvent: boolean;
  canEditEventMeta: boolean;

  showBudget: boolean;

  participants: Participant[];
  rsvpSummary: RsvpSummary;
};

const factLinkClass =
  "text-primary hover:bg-primary/5 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-medium no-underline";

function HeaderFact({
  icon,
  value,
  placeholder,
  editLabel,
  onEdit,
  children,
}: {
  icon: ReactNode;
  value: string | null;
  placeholder: string;
  editLabel: string;
  onEdit?: () => void;
  children?: ReactNode;
}) {
  const content = (
    <>
      <span className="shrink-0">{icon}</span>
      <span className={cn("min-w-0 font-medium break-words", !value && "text-muted-foreground")}>
        {value || placeholder}
        {onEdit ? (
          <span className="text-muted-foreground ml-2 text-sm font-normal underline underline-offset-4">
            {value ? "Modifier" : "Choisir"}
          </span>
        ) : null}
      </span>
    </>
  );
  const className = "flex min-h-11 min-w-0 flex-1 items-center gap-3 py-1 text-left";

  return (
    <div className="flex items-center gap-2">
      {onEdit ? (
        <button
          type="button"
          onClick={onEdit}
          aria-label={value ? `${editLabel} : ${value}` : placeholder}
          className={cn(className, "cursor-pointer")}
        >
          {content}
        </button>
      ) : (
        <div className={className}>{content}</div>
      )}
      {children}
    </div>
  );
}

export function EventHeader({
  event,
  slug,
  schedulePollOpen,
  locationPollOpen,
  meId,
  isAdmin,
  canEditEvent,
  canEditEventMeta,
  participants,
  rsvpSummary,
}: Props) {
  const [locOpen, setLocOpen] = useState(false);
  const [dateDialogOpen, setDateDialogOpen] = useState(false);

  const when = capitalizeFirst(formatEventDateLong(event.eventOn, event.eventTime));
  const directionsUrl = getDirectionsUrl(event.location);

  const summaryContent = (
    <ParticipantsSummary participants={participants} summary={rsvpSummary} compact />
  );

  const summaryTrigger = (
    <Link
      href={`/event/${slug}/participants`}
      className="hover:bg-muted/60 -ml-2 flex min-h-11 items-center gap-2 rounded-full px-2 transition focus-visible:ring-2 focus-visible:ring-(--primary) focus-visible:ring-offset-2 focus-visible:outline-none"
      aria-label="Voir les participants"
    >
      {summaryContent}
    </Link>
  );

  return (
    <>
      <div className="pb-1">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="text-muted-foreground h-7 px-1 text-xs"
        >
          <Link href="/event" className="inline-flex items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Revenir à mes événements
          </Link>
        </Button>
      </div>

      <header className="space-y-4 pb-1">
        <h1 className="text-foreground text-2xl leading-tight font-semibold text-balance break-words sm:text-3xl">
          {event.title}
        </h1>

        <div className="space-y-1">
          <HeaderFact
            icon={<Calendar className="text-primary size-5" aria-hidden="true" />}
            value={when}
            placeholder="Date à définir"
            editLabel="Modifier la date"
            onEdit={canEditEventMeta ? () => setDateDialogOpen(true) : undefined}
          >
            {event.eventOn ? (
              <a
                href={`/api/events/${encodeURIComponent(slug)}/calendar`}
                className={factLinkClass}
                aria-label="Ajouter à mon agenda"
              >
                <CalendarPlus className="size-4" aria-hidden="true" />
                Agenda
              </a>
            ) : null}
          </HeaderFact>
          <HeaderFact
            icon={<MapPin className="text-primary size-5" aria-hidden="true" />}
            value={event.location}
            placeholder="Lieu à définir"
            editLabel="Modifier le lieu"
            onEdit={canEditEventMeta ? () => setLocOpen(true) : undefined}
          >
            {directionsUrl ? (
              <a href={directionsUrl} target="_blank" rel="noreferrer" className={factLinkClass}>
                <Navigation className="size-4" aria-hidden="true" />
                Itinéraire
              </a>
            ) : null}
          </HeaderFact>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {summaryTrigger}
          {isAdmin && canEditEvent ? (
            <EventHeaderActions
              event={event}
              allowAccountlessParticipants={event.allowAccountlessParticipants}
            />
          ) : null}
        </div>
      </header>

      <DateSetupEntryPoint
        open={dateDialogOpen}
        onOpenChange={setDateDialogOpen}
        eventId={event.id}
        slug={slug}
        initialDate={event.eventOn}
        schedulePoll={schedulePollOpen ?? null}
        meId={meId}
        enabled={canEditEventMeta}
      />

      <LocationSetupEntryPoint
        open={locOpen}
        onOpenChange={setLocOpen}
        eventId={event.id}
        slug={slug}
        initialLocation={event.location}
        locationPoll={locationPollOpen ?? null}
        meId={meId}
        enabled={canEditEventMeta}
      />
    </>
  );
}
