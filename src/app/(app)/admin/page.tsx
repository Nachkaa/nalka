import type { Metadata } from "next";
import type { ReactNode } from "react";

import { getUsageReport } from "@/features/admin/server/get-usage-report";
import { requirePlatformAdmin } from "@/features/admin/server/require-platform-admin";
import { noIndexMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { ...noIndexMetadata, title: "Console" };

function monthLabel(month: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {note ? <p className="text-muted-foreground text-sm">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Stats({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="bg-card flex flex-col-reverse justify-end gap-1 rounded-xl border p-4"
        >
          <dt className="text-muted-foreground text-sm">{label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function AdminPage() {
  const report = await getUsageReport(await requirePlatformAdmin());
  const { people, events, secretSanta, activity, features } = report;
  const cameAlone = people.outsideCircle;

  return (
    <div className="space-y-10 px-4 py-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Qui utilise Nalka</h1>
        <p className="text-pretty">
          {cameAlone === 0
            ? "Personne ne s’est encore connecté en dehors de ton entourage."
            : `${cameAlone} ${cameAlone > 1 ? "personnes se sont connectées" : "personne s’est connectée"} sans événement commun avec toi ou tes proches.`}
        </p>
        <p className="text-muted-foreground text-sm">
          Des totaux uniquement, sans nom ni contenu. Ton compte n’est pas compté dans les
          personnes.
        </p>
      </header>

      <Section
        title="Personnes"
        note="Le lien se mesure par les événements en commun : direct avec toi, ou par l’intermédiaire de quelqu’un."
      >
        <Stats
          items={[
            { label: "Sans lien avec toi", value: people.outsideCircle },
            { label: "Un événement en commun avec toi", value: people.directCircle },
            { label: "Reliées par un proche", value: people.extendedCircle },
            { label: "Invitées, jamais connectées", value: people.neverSignedIn },
            { label: "Actives sur 7 jours", value: activity.active7Days },
            { label: "Actives sur 30 jours", value: activity.active30Days },
            {
              label: "Lien de connexion demandé, jamais utilisé",
              value: activity.abandonedSignIns,
            },
          ]}
        />
      </Section>

      <Section title="Événements">
        <Stats
          items={[
            { label: "Au total", value: events.total },
            { label: "Créés par d’autres que toi", value: events.byOthers },
            { label: "Créés sans lien avec toi", value: events.outsideCircle },
            { label: "Avec au moins 2 personnes", value: events.shared },
          ]}
        />
      </Section>

      <Section title="Secret Santa">
        <Stats
          items={[
            { label: "Créés", value: secretSanta.total },
            { label: "Créés par d’autres que toi", value: secretSanta.byOthers },
            { label: "Tirage effectué", value: secretSanta.drawn },
          ]}
        />
      </Section>

      <Section title="Fonctionnalités utilisées" note="Nombre d’événements avec du vrai contenu.">
        <Stats
          items={[
            { label: "Listes de cadeaux", value: features.gifts },
            { label: "Qui apporte quoi", value: features.potluck },
            { label: "Sondages avec votes", value: features.polls },
            { label: "Programme", value: features.timeline },
            { label: "Dépenses partagées", value: features.sharedExpenses },
            { label: "Budget prestataires", value: features.providerBudget },
          ]}
        />
      </Section>

      <Section title="Mois par mois">
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm tabular-nums">
            <thead className="bg-muted text-left">
              <tr>
                {["Mois", "Comptes", "Événements", "Par d’autres", "Secret Santa", "Tirages"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 py-2 font-medium whitespace-nowrap"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {report.months.map((row) => (
                <tr key={row.month} className="border-t">
                  <th scope="row" className="px-4 py-2 text-left font-normal whitespace-nowrap">
                    {monthLabel(row.month)}
                  </th>
                  <td className="px-4 py-2">{row.accounts}</td>
                  <td className="px-4 py-2">{row.events}</td>
                  <td className="px-4 py-2">{row.eventsByOthers}</td>
                  <td className="px-4 py-2">{row.secretSantas}</td>
                  <td className="px-4 py-2">{row.secretSantasDrawn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
