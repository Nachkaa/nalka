"use client";

import { Pencil, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { formatBringerName } from "../lib/potluck-utils";
import type { PotluckItem as PotluckItemType } from "../types";

type PotluckItemProps = {
  item: PotluckItemType;
  currentUserId?: string;
  canContribute: boolean;
  canEdit: boolean;
  canDelete: boolean;
  editMode: boolean;
  onToggle: (itemId: string) => void;
  onEdit: (item: PotluckItemType) => void;
  onDelete: (itemId: string) => void;
  isPending: boolean;
};

export function PotluckItem({
  item,
  currentUserId,
  canContribute,
  canEdit,
  canDelete,
  editMode,
  onToggle,
  onEdit,
  onDelete,
  isPending,
}: PotluckItemProps) {
  const currentUserBrings = item.bringers.some((bringer) => bringer.userId === currentUserId);
  const bringersLabel = item.bringers
    .map((bringer) => formatBringerName(bringer.user, bringer.userId === currentUserId))
    .join(", ");

  return (
    <div
      className={cn(
        "bg-card flex min-h-16 items-center gap-3 rounded-xl border px-4 py-2",
        currentUserBrings && "border-primary/40 bg-primary/5",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">{item.label}</p>
        {item.note ? (
          <p className="text-muted-foreground text-sm break-words">{item.note}</p>
        ) : null}
        <p className={cn("text-sm break-words", !bringersLabel && "text-muted-foreground")}>
          {bringersLabel || "Personne pour l’instant"}
        </p>
      </div>

      {!editMode && canContribute && currentUserId ? (
        <Button
          type="button"
          variant={currentUserBrings ? "ghost" : bringersLabel ? "outline" : "default"}
          className="h-11"
          disabled={isPending}
          aria-label={
            currentUserBrings ? `Ne plus apporter : ${item.label}` : `J’apporte : ${item.label}`
          }
          onClick={() => onToggle(item.id)}
        >
          {currentUserBrings ? "Annuler" : bringersLabel ? "Moi aussi" : "Je prends"}
        </Button>
      ) : null}

      {editMode && (canEdit || canDelete) ? (
        <div className="flex shrink-0 items-center gap-1">
          {canEdit ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(item)}
              disabled={isPending}
              className="size-11"
            >
              <Pencil className="h-4 w-4" />
              <span className="sr-only">Modifier</span>
            </Button>
          ) : null}

          {canDelete ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={isPending}
                  className="text-destructive hover:text-destructive size-11"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Supprimer</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer cet élément ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Cette action est irréversible. L&apos;élément &quot;{item.label}&quot; sera
                    supprimé définitivement.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(item.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Supprimer
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
