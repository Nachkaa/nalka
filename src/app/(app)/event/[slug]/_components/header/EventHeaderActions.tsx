"use client";

import { Pencil, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";

import { ShareEventDialog } from "./ShareEventDialog";

type Props = Pick<
  ComponentProps<typeof ShareEventDialog>,
  "event" | "allowAccountlessParticipants"
>;

export function EventHeaderActions({ event, allowAccountlessParticipants }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const inviteRequest = useSearchParams().get("inviter");
  const [opened, setOpened] = useState(false);

  function handleOpenChange(open: boolean) {
    setOpened(open);
    if (!open && inviteRequest) router.replace(pathname, { scroll: false });
  }

  return (
    <div className="flex items-center gap-2">
      <Button type="button" className="h-11 px-4" onClick={() => setOpened(true)}>
        <UserPlus aria-hidden="true" />
        Inviter
      </Button>
      <Button asChild variant="outline" className="size-11 p-0">
        <Link href={`/event/${event.slug}/edit`} prefetch={false} aria-label="Modifier l’événement">
          <Pencil aria-hidden="true" />
        </Link>
      </Button>
      <ShareEventDialog
        open={opened || inviteRequest !== null}
        onOpenChange={handleOpenChange}
        justCreated={inviteRequest === "nouveau"}
        allowAccountlessParticipants={allowAccountlessParticipants}
        event={event}
      />
    </div>
  );
}
