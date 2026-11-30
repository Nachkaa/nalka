"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EVENT_TITLE_MAX_LENGTH } from "@/domain/events";
import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { createQuickSecretSanta } from "./actions";

export function QuickSecretSantaForm({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [title, setTitle] = useState("");
  const [error, submit, isPending] = useActionState(createQuickSecretSanta, "");

  return (
    <div className="mx-auto w-full max-w-lg space-y-5">
      <form
        action={submit}
        className="bg-card space-y-5 rounded-2xl border p-5 shadow-sm sm:p-7"
        aria-busy={isPending}
      >
        <div className="space-y-2">
          <Label htmlFor="secret-santa-title">Nom du groupe</Label>
          <Input
            id="secret-santa-title"
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex. Noël entre amis"
            maxLength={EVENT_TITLE_MAX_LENGTH}
            required
            readOnly={isPending}
            aria-describedby={error ? "secret-santa-error" : undefined}
            className="h-12 text-base"
          />
        </div>

        {error ? (
          <p id="secret-santa-error" className="text-destructive text-sm" role="alert">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="h-12 w-full rounded-full" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Préparation…
            </>
          ) : (
            <>
              {isAuthenticated ? "Créer mon Secret Santa" : "Enregistrer et me connecter"}
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
        {!isAuthenticated ? (
          <p className="text-muted-foreground text-sm">
            Connectez-vous pour retrouver votre groupe et envoyer les invitations.
          </p>
        ) : null}
      </form>

      <Link
        href="/event/new?occasion=christmas&mode=complete"
        className="text-muted-foreground hover:text-foreground inline-block text-sm underline underline-offset-4"
      >
        Configurer les détails avant de créer
      </Link>
    </div>
  );
}
