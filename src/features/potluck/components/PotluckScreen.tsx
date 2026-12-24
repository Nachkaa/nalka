"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { usePotluckSection } from "../lib/use-potluck-section";
import type { PotluckModuleProps } from "../types";
import { PotluckCreateDialog } from "./PotluckCreateDialog";
import { PotluckDisableAlert } from "./PotluckDisableAlert";
import { PotluckEditDialog } from "./PotluckEditDialog";
import { PotluckEmptyState, PotluckStarters } from "./PotluckEmptyState";
import { PotluckList } from "./PotluckList";

type PotluckScreenProps = PotluckModuleProps & {
  deactivateModule?: (() => Promise<{ ok: boolean; error?: string }>) | null;
};

export function PotluckScreen({
  eventId,
  slug,
  items,
  members,
  currentUserId,
  userRole,
  deactivateModule,
}: PotluckScreenProps) {
  const [disableAlertOpen, setDisableAlertOpen] = useState(false);
  const {
    isPending,
    createOpen,
    setCreateOpen,
    editingItem,
    setEditingItem,
    editMode,
    setEditMode,
    handleCreate,
    handleQuickAdd,
    handleUpdate,
    handleDelete,
    handleToggle,
    handleDisable,
  } = usePotluckSection(eventId, slug, deactivateModule);

  const isOwner = userRole === "OWNER";
  const isAdmin = userRole === "ADMIN";
  const canManage = isOwner || isAdmin;
  const canContribute = !!userRole;
  const isEmpty = items.length === 0;

  const unclaimed = items.filter((item) => item.bringers.length === 0).length;
  const canEditSome = canManage || items.some((item) => item.createdById === currentUserId);

  return (
    <>
      <section className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Qui ramène quoi</h2>
            {!isEmpty ? (
              <p className="text-muted-foreground mt-1" role="status">
                {unclaimed > 0
                  ? `Il manque encore ${unclaimed} chose${unclaimed > 1 ? "s" : ""}`
                  : "Tout est pris en charge"}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!isEmpty && canEditSome ? (
              <Button
                variant={editMode ? "secondary" : "ghost"}
                className="h-11"
                onClick={() => setEditMode(!editMode)}
              >
                {editMode ? "Terminé" : "Modifier"}
              </Button>
            ) : null}
            {isOwner && deactivateModule && editMode ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Retirer cette option de l’événement"
                onClick={() => setDisableAlertOpen(true)}
                className="text-destructive hover:text-destructive size-11"
              >
                <Trash2 aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>

        {isEmpty ? (
          <PotluckEmptyState
            canManage={canManage}
            isPending={isPending}
            onQuickAdd={handleQuickAdd}
            onAdd={() => setCreateOpen(true)}
          />
        ) : (
          <PotluckList
            items={items}
            currentUserId={currentUserId}
            canContribute={canContribute}
            editMode={editMode}
            canManage={canManage}
            onToggle={handleToggle}
            onEdit={setEditingItem}
            onDelete={handleDelete}
            isPending={isPending}
          />
        )}

        {!isEmpty || canManage ? (
          <Button variant="outline" className="h-12 w-full" onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden="true" />
            {canManage ? "Ajouter autre chose à la liste" : "J’apporte autre chose"}
          </Button>
        ) : null}

        {!isEmpty && canManage ? (
          <div className="space-y-2">
            <p className="text-muted-foreground text-sm">Souvent oublié</p>
            <PotluckStarters
              isPending={isPending}
              onQuickAdd={handleQuickAdd}
              usedLabels={items.map((item) => item.label)}
            />
          </div>
        ) : null}
      </section>

      <PotluckCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreate}
        canManage={canManage}
        isPending={isPending}
      />

      <PotluckEditDialog
        item={editingItem}
        onOpenChange={(open) => !open && setEditingItem(null)}
        onSubmit={handleUpdate}
        isPending={isPending}
        currentUserId={currentUserId}
        members={members}
      />

      <PotluckDisableAlert
        open={disableAlertOpen}
        onOpenChange={setDisableAlertOpen}
        onConfirm={handleDisable}
        isPending={isPending}
      />
    </>
  );
}
