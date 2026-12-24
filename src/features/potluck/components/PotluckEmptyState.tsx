"use client";

import { Button } from "@/components/ui/button";
import type { BringCategory } from "@prisma/client";
import { Plus } from "lucide-react";

const STARTERS: Array<{ label: string; category: BringCategory }> = [
  { label: "Boissons sans alcool", category: "DRINKS" },
  { label: "Vin ou bière", category: "DRINKS" },
  { label: "Glaçons", category: "DRINKS" },
  { label: "Apéro", category: "FOOD" },
  { label: "Salade", category: "FOOD" },
  { label: "Pain", category: "FOOD" },
  { label: "Dessert", category: "FOOD" },
  { label: "Chaises", category: "GEAR" },
  { label: "Enceinte", category: "GEAR" },
];

type Props = {
  canManage: boolean;
  isPending: boolean;
  onQuickAdd: (item: { label: string; category: BringCategory }) => void;
  onAdd: () => void;
  usedLabels?: string[];
};

export function PotluckStarters({
  isPending,
  onQuickAdd,
  usedLabels = [],
}: Pick<Props, "isPending" | "onQuickAdd" | "usedLabels">) {
  const used = new Set(usedLabels.map((label) => label.toLowerCase()));
  const starters = STARTERS.filter(({ label }) => !used.has(label.toLowerCase()));
  if (starters.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {starters.map((item) => (
        <Button
          key={item.label}
          type="button"
          variant="outline"
          className="h-11 rounded-full"
          disabled={isPending}
          onClick={() => onQuickAdd(item)}
        >
          <Plus aria-hidden="true" />
          {item.label}
        </Button>
      ))}
    </div>
  );
}

export function PotluckEmptyState({ canManage, isPending, onQuickAdd, onAdd }: Props) {
  if (!canManage) {
    return (
      <div className="space-y-4">
        <p className="text-muted-foreground">
          La liste est vide pour l’instant. Dites ce que vous comptez apporter, les autres le
          verront.
        </p>
        <Button type="button" className="h-12 px-5 text-base" onClick={onAdd}>
          <Plus aria-hidden="true" />
          J’apporte quelque chose
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        De quoi avez-vous besoin ? Touchez pour ajouter à la liste, vos invités choisiront ce qu’ils
        prennent.
      </p>
      <PotluckStarters isPending={isPending} onQuickAdd={onQuickAdd} />
    </div>
  );
}
