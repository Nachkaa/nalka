"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createInviteToken } from "@/features/events/actions/invite";
import { Copy, Loader2, Share2 } from "lucide-react";
import { useState, useTransition } from "react";

export function GroupInvitation({ slug, justCreated }: { slug: string; justCreated: boolean }) {
  const [invitationUrl, setInvitationUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Lien copié.");
    } catch {
      setMessage("Sélectionnez le lien ci-dessous pour le copier.");
    }
  }

  function copyInvitation() {
    if (invitationUrl) {
      void copyLink(invitationUrl);
      return;
    }

    setError("");
    startTransition(async () => {
      try {
        const { url } = await createInviteToken(slug, { uses: "group" });
        setInvitationUrl(url);
        await copyLink(url);
      } catch {
        setError("Impossible de créer le lien d’invitation. Réessayez.");
      }
    });
  }

  async function shareInvitation() {
    try {
      await navigator.share({ title: "Invitation à un Secret Santa", url: invitationUrl });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage("Utilisez le bouton de copie pour partager votre invitation.");
    }
  }

  return (
    <section
      aria-labelledby="group-invitation-title"
      className="border-primary/20 bg-primary/5 space-y-3 rounded-2xl border p-4 md:p-6"
    >
      <div className="space-y-1">
        <h2 id="group-invitation-title" className="text-lg font-semibold">
          {justCreated ? "Votre Secret Santa est prêt" : "Inviter votre groupe"}
        </h2>
        <p className="text-muted-foreground text-sm">
          Partagez le même lien avec tout le groupe, par exemple dans WhatsApp.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={copyInvitation} disabled={isPending}>
          {isPending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Copy aria-hidden="true" />
          )}
          {isPending ? "Préparation du lien…" : "Copier le lien d’invitation"}
        </Button>
        {invitationUrl && typeof navigator.share === "function" ? (
          <Button type="button" variant="outline" onClick={shareInvitation}>
            <Share2 aria-hidden="true" />
            Partager
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="text-muted-foreground text-sm" role="status">
          {message}
        </p>
      ) : null}
      {invitationUrl ? (
        <Input
          aria-label="Lien d’invitation du groupe"
          value={invitationUrl}
          onFocus={(event) => event.currentTarget.select()}
          readOnly
          data-ph-no-capture=""
          className="bg-background text-base"
        />
      ) : null}
    </section>
  );
}
