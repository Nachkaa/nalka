"use client";

import { Check, Copy, Loader2, Mail, MessageCircle, Share2, UserRoundPlus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { createInviteToken } from "@/features/events/actions/invite";
import { buildInvitationMessage, buildWhatsAppUrl } from "@/features/events/share";

import { InviteMemberForm } from "../participants/AddEventMembers";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  justCreated?: boolean;
  allowAccountlessParticipants: boolean;
  event: {
    id: string;
    slug: string;
    title: string;
    eventOn: string | null;
    eventTime: string | null;
    location: string | null;
  };
};

/**
 * Un seul lien pour tout le groupe. Il est préparé à l'ouverture, pour que copier et partager
 * répondent directement au toucher : Safari bloque ces actions après un appel réseau.
 */
export function ShareEventDialog({
  open,
  onOpenChange,
  justCreated = false,
  allowAccountlessParticipants,
  event,
}: Props) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");
  const [byEmail, setByEmail] = useState(false);

  const prepareLink = useCallback(async () => {
    setFailed(false);
    try {
      setUrl((await createInviteToken(event.slug, { uses: "group" })).url);
    } catch {
      setFailed(true);
    }
  }, [event.slug]);

  useEffect(() => {
    if (open && !url) void prepareLink();
  }, [open, url, prepareLink]);

  const invitation = buildInvitationMessage(event);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${invitation}\n${url}`);
      setCopied(true);
      setMessage("Invitation copiée. Collez-la dans votre groupe.");
    } catch {
      setMessage("Copie bloquée par le navigateur : sélectionnez le lien ci-dessous.");
    }
  }

  async function share() {
    try {
      await navigator.share({ title: event.title, text: invitation, url });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage("Le partage n’a pas fonctionné. Utilisez « Copier l’invitation ».");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setByEmail(false);
          setCopied(false);
          setMessage("");
        }
      }}
    >
      <DialogContent className="max-h-dvh overflow-y-auto sm:max-w-md">
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="text-xl leading-tight">
            {justCreated ? "C’est prêt. Invitez votre groupe" : "Inviter des personnes"}
          </DialogTitle>
          <DialogDescription>
            Un seul lien pour tout le monde. Chacun voit la date et le lieu, puis dit s’il vient.
          </DialogDescription>
        </DialogHeader>

        {failed ? (
          <div className="space-y-3" role="alert">
            <p className="text-sm">
              Le lien n’a pas pu être créé. L’événement est peut-être complet, ou la connexion a été
              coupée.
            </p>
            <Button type="button" variant="outline" onClick={() => void prepareLink()}>
              Réessayer
            </Button>
          </div>
        ) : !url ? (
          <p className="text-muted-foreground flex items-center gap-2 py-8 text-sm" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Préparation du lien…
          </p>
        ) : (
          <div className="space-y-3">
            <Button asChild className="h-12 w-full text-base">
              <a href={buildWhatsAppUrl(invitation, url)} target="_blank" rel="noreferrer">
                <MessageCircle aria-hidden="true" />
                Envoyer sur WhatsApp
              </a>
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-12 flex-1"
                onClick={() => void copy()}
              >
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? "Copiée" : "Copier l’invitation"}
              </Button>
              {typeof navigator !== "undefined" && typeof navigator.share === "function" ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 flex-1"
                  onClick={() => void share()}
                >
                  <Share2 aria-hidden="true" />
                  Autre appli
                </Button>
              ) : null}
            </div>
            <Input
              aria-label="Lien d’invitation"
              value={url}
              readOnly
              data-ph-no-capture=""
              className="text-muted-foreground h-11 text-base"
              onFocus={(e) => e.currentTarget.select()}
            />
            <p className="text-muted-foreground min-h-5 text-sm" role="status">
              {message}
            </p>
          </div>
        )}

        <div className="border-t pt-3">
          {byEmail ? (
            <InviteMemberForm eventId={event.id} />
          ) : (
            <div className="flex flex-col items-start">
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-2"
                onClick={() => setByEmail(true)}
              >
                <Mail aria-hidden="true" />
                Inviter une adresse e-mail
              </Button>
              {allowAccountlessParticipants ? (
                <Button asChild variant="ghost" className="h-11 px-2">
                  <Link href={`/event/${event.slug}/participants/add-relative?from=event`}>
                    <UserRoundPlus aria-hidden="true" />
                    Ajouter un enfant ou un proche sans compte
                  </Link>
                </Button>
              ) : null}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
