"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { resetTournamentDataAction } from "@/app/actions/tournament/reset";
import { Button } from "@/components/ui/button";

export function ResetTournamentButton() {
  const [confirmation, setConfirmation] = useState("");
  const [isPending, startTransition] = useTransition();

  const canReset = confirmation.trim().toUpperCase() === "VIDER";

  const handleReset = () => {
    if (!canReset) {
      toast.error("Ecris VIDER pour confirmer la remise a zero");
      return;
    }

    const confirmed = window.confirm(
      "Cette action vide les equipes, joueurs, paiements, poules, matchs, qualifies et arbre. Continuer ?"
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await resetTournamentDataAction();

      if (result.success) {
        toast.success("Tournoi termine, donnees videes");
        setConfirmation("");
        window.location.href = "/admin/tournoi/format";
      } else {
        toast.error(result.error || "Impossible de vider le tournoi");
      }
    });
  };

  return (
    <section className="rounded-lg border border-red-400/20 bg-red-400/10 p-4">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-red-400/10 text-red-200">
          <AlertTriangle className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-red-100">Terminer et vider le tournoi</h2>
          <p className="mt-1 text-sm text-red-50/75">
            Supprime les donnees du tournoi courant pour recommencer un nouveau tournoi. Les admins et les parametres restent en place.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <input
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="Ecris VIDER"
              className="h-10 rounded-lg border border-red-300/20 bg-black/20 px-3 text-sm text-white outline-none placeholder:text-red-50/40 focus:border-red-200/50"
              disabled={isPending}
            />
            <Button
              type="button"
              variant="destructive"
              disabled={!canReset || isPending}
              onClick={handleReset}
              className="w-full sm:w-auto"
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
              Vider le tournoi
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
