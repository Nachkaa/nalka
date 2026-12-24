"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { POTLUCK_CATEGORIES } from "../lib/potluck-config";

type PotluckCreateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (formData: FormData) => void;
  isPending: boolean;
  canManage: boolean;
};

export function PotluckCreateDialog({
  open,
  onOpenChange,
  onSubmit,
  isPending,
  canManage,
}: PotluckCreateDialogProps) {
  const [category, setCategory] = useState<string>("FOOD");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {canManage ? "Ajouter à la liste" : "J’apporte quelque chose"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="category">Catégorie</Label>
              <Select name="category" value={category} onValueChange={setCategory} required>
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {POTLUCK_CATEGORIES.map(({ value, label, Icon }) => (
                    <SelectItem key={value} value={value}>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        <span>{label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="label">
                Quoi ? <span className="text-destructive">*</span>
              </Label>
              <Input
                id="label"
                name="label"
                placeholder="Ex. Tarte aux pommes"
                required
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">Note (optionnel)</Label>
              <Textarea id="note" name="note" placeholder="Ex. pour 8 personnes" rows={2} />
            </div>

            {canManage ? (
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" name="autoJoin" className="accent-primary size-5" />
                Je m’en occupe moi-même
              </label>
            ) : (
              <input type="hidden" name="autoJoin" value="on" />
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Ajout…" : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
