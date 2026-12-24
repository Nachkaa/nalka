import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { getEventAccessContext } from "@/features/events/access";
import { getCurrentUser } from "@/lib/session";

type Props = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

/**
 * Remplace l'erreur serveur brute par une explication. Le message est le même que l'événement
 * existe ou non, et chaque page garde son propre contrôle d'accès.
 */
export default async function EventLayout({ children, params }: Props) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user || (await getEventAccessContext({ slug, userId: user.userId }))) return children;

  return (
    <section className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-balance">Vous n’avez pas accès à cet événement</h1>
      <p className="text-muted-foreground text-pretty">
        Il est réservé à ses invités, ou il n’existe plus. Demandez à l’organisateur de vous envoyer
        le lien d’invitation : l’adresse de la page ne suffit pas pour entrer.
      </p>
      <Button asChild className="h-11 px-6">
        <Link href="/event">Voir mes événements</Link>
      </Button>
    </section>
  );
}
