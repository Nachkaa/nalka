"use client";

import { signIn } from "next-auth/react";
import { useState, useTransition } from "react";
import { z } from "zod";
import { Check, HelpCircle, Loader2, MailCheck, X } from "lucide-react";

import { sendMagicLink } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleIcon } from "@/features/auth/google-icon";
import { cn } from "@/lib/utils";

const ANSWERS = [
  { value: "GOING", label: "Je viens", Icon: Check },
  { value: "MAYBE", label: "Peut-être", Icon: HelpCircle },
  { value: "NOT_GOING", label: "Je ne peux pas", Icon: X },
] as const;

type Answer = (typeof ANSWERS)[number]["value"];

const Email = z.string().email().max(254);

export function InvitationForm({ code, googleEnabled }: { code: string; googleEnabled: boolean }) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const params = new URLSearchParams({ code });
  if (answer) params.set("rsvp", answer);
  const destination = `/join?${params}`;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Email.safeParse(email.trim());
    if (!parsed.success) {
      setError("Vérifiez votre adresse e-mail.");
      return;
    }
    setError("");
    startTransition(async () => {
      const result = await sendMagicLink({ email: parsed.data, redirectTo: destination });
      if (result.ok) setSentTo(parsed.data);
      else setError("L’e-mail n’est pas parti. Réessayez dans un instant.");
    });
  }

  if (sentTo) {
    return (
      <div className="space-y-3 text-center" role="status">
        <MailCheck className="text-primary mx-auto size-10" aria-hidden="true" />
        <h2 className="text-lg font-semibold">Ouvrez votre boîte mail</h2>
        <p className="text-muted-foreground text-sm text-pretty">
          Touchez le lien envoyé à <strong className="text-foreground break-all">{sentTo}</strong>{" "}
          et vous arrivez directement dans l’événement
          {answer ? ", avec votre réponse déjà enregistrée" : ""}. Pensez à regarder dans les
          indésirables.
        </p>
        <Button type="button" variant="ghost" className="h-11" onClick={() => setSentTo("")}>
          Utiliser une autre adresse
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold">Vous venez ?</legend>
        <div className="grid grid-cols-3 gap-2">
          {ANSWERS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={answer === value}
              onClick={() => setAnswer((current) => (current === value ? null : value))}
              className={cn(
                "flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-sm leading-tight font-medium transition-colors",
                answer === value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-muted",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">
          Dernière étape : dites-nous qui vous êtes. Pas de mot de passe.
        </p>
        {googleEnabled ? (
          <>
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full text-base"
              onClick={() => void signIn("google", { callbackUrl: destination })}
            >
              <GoogleIcon />
              Continuer avec Google
            </Button>
            <p className="text-muted-foreground text-center text-sm">ou par e-mail</p>
          </>
        ) : null}
        <form onSubmit={submit} noValidate className="space-y-3">
          <Label htmlFor="email">Votre e-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="vous@exemple.fr"
            className="h-12 text-base"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? "email-error" : undefined}
          />
          {error ? (
            <p id="email-error" role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={isPending} className="h-12 w-full text-base">
            {isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {answer ? "Envoyer ma réponse" : "Voir l’événement"}
          </Button>
        </form>
      </div>
    </div>
  );
}
