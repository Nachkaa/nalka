"use client";

import { Button } from "@/components/ui/button";
import { DatePickerISO } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { EventScheduleMode } from "@prisma/client";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { StepHeading } from "./StepHeading";
import { formatIsoToFrenchDate } from "@/lib/dates/format-date";

type Props = {
  mode: EventScheduleMode;
  date: string;
  time: string;
  pollDates: string[];
  onChange: (patch: {
    scheduleMode?: EventScheduleMode;
    scheduleDate?: string;
    scheduleTime?: string;
    pollDates?: string[];
  }) => void;
};

function fmtPollDate(iso: string) {
  return formatIsoToFrenchDate(iso);
}

export function StepSchedule({ mode, date, time, pollDates, onChange }: Props) {
  const [pollPickerValue, setPollPickerValue] = useState("");

  function addPollDate(v: string) {
    if (!v) return;
    const next = Array.from(new Set([...pollDates, v])).sort();
    onChange({ pollDates: next });
  }

  function removePollDate(v: string) {
    onChange({ pollDates: pollDates.filter((d) => d !== v) });
  }

  const [activeDate, setActiveDate] = useState<string | null>(null);
  const chipsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeDate) return;

    function onPointerDown(e: PointerEvent) {
      const el = chipsRef.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) setActiveDate(null);
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [activeDate]);

  return (
    <div className="space-y-4">
      <StepHeading
        title="Date"
        subtitle="Choisissez une date, proposez un sondage ou laissez ce point à définir."
      />

      <Tabs value={mode} onValueChange={(v) => onChange({ scheduleMode: v as EventScheduleMode })}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="EXACT">Date</TabsTrigger>
          <TabsTrigger value="POLL">Sondage</TabsTrigger>
          <TabsTrigger value="TBD">À définir</TabsTrigger>
        </TabsList>

        <TabsContent value="EXACT" className="mt-4 space-y-2">
          <Label htmlFor="date">Choisir une date</Label>
          <DatePickerISO
            value={date}
            onChange={(iso) => onChange({ scheduleDate: iso ?? "" })}
            placeholder="Sélectionner une date"
            disablePast
            autoOpen={false}
          />
        </TabsContent>

        <TabsContent value="POLL" className="mt-4 space-y-3">
          <p className="text-muted-foreground text-sm">
            Ajoutez quelques dates possibles. Les participants voteront ensuite dans
            l&apos;événement.
          </p>

          <div ref={chipsRef} className="flex flex-wrap gap-2">
            {pollDates.length === 0 ? (
              <span className="text-muted-foreground text-xs">Aucune date ajoutée.</span>
            ) : (
              pollDates.map((iso) => {
                const active = activeDate === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      if (active) {
                        removePollDate(iso);
                        setActiveDate(null);
                      } else {
                        setActiveDate(iso);
                      }
                    }}
                    className={[
                      "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
                      active ? "border-red-500 bg-red-50 text-red-700" : "bg-[var(--card)]",
                    ].join(" ")}
                  >
                    <span className="font-medium">{fmtPollDate(iso)}</span>
                    {active && <span className="ml-2 text-xs font-semibold">Supprimer</span>}
                  </button>
                );
              })
            )}
          </div>

          <div className="space-y-2">
            <DatePickerISO
              value={pollPickerValue}
              onChange={(iso) => {
                const v = iso ?? "";
                setPollPickerValue(v);
                if (!v) return;

                addPollDate(v);
                setPollPickerValue("");
              }}
              placeholder="Ajouter une date"
              disablePast
              autoOpen={false}
            />

            <p className="text-muted-foreground text-xs">Conseil: 2 à 5 dates max.</p>
          </div>
        </TabsContent>

        <TabsContent value="TBD" className="text-muted-foreground mt-4 text-sm">
          L&apos;événement sera créé en mode planification. Vous pourrez définir la date plus tard
          depuis la page de l&apos;événement.
        </TabsContent>

        <div className="space-y-2 pt-4">
          <Label htmlFor="scheduleTime">Heure (optionnel)</Label>

          <div className="flex items-center gap-2">
            {/* Champ natif : la roulette du téléphone, sans liste de 96 horaires à parcourir. */}
            <Input
              id="scheduleTime"
              type="time"
              value={time}
              onChange={(event) => onChange({ scheduleTime: event.target.value })}
              className="h-12 text-base"
            />

            {time ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onChange({ scheduleTime: "" })}
                aria-label="Effacer l'heure"
              >
                <X className="h-4 w-4" aria-hidden />
              </Button>
            ) : null}
          </div>

          <p className="text-muted-foreground text-xs">
            Vos invités la verront dans l’invitation et dans leur agenda.
          </p>
        </div>
      </Tabs>
    </div>
  );
}
