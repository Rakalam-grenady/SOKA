"use client";

import { useState, useEffect, type FormEvent } from "react";
import { Banknote, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResetTournamentButton } from "@/components/ResetTournamentButton";
import { getFraisInscriptionAction, updateFraisInscriptionAction } from "@/app/actions/config/get";
import type { FraisInscriptionConfig } from "@/lib/types/tournament";

export default function ParametresPage() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [montant, setMontant] = useState(1000);
  const [devise] = useState("MGA");

  useEffect(() => {
    async function loadConfig() {
      try {
        const result = await getFraisInscriptionAction();
        if (result.success && result.data) {
          setMontant(result.data.montant ?? 1000);
        } else {
          toast.error(result.error || "Erreur lors du chargement de la configuration");
        }
      } catch (error) {
        console.error("Erreur chargement:", error);
        toast.error("Erreur lors du chargement de la configuration");
      } finally {
        setLoading(false);
      }
    }

    loadConfig();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload: FraisInscriptionConfig = {
        montant,
        devise,
        actif: true,
      };

      const result = await updateFraisInscriptionAction(payload);

      if (result.success && result.data) {
        toast.success("Frais d'inscription mis a jour");
        setMontant(result.data.montant ?? montant);
      } else {
        toast.error(result.error || "Erreur inconnue");
      }
    } catch (error) {
      console.error("Erreur:", error);
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="h-36 animate-pulse rounded-lg bg-[#181830]" />;
  }

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <section className="">
        <div className="flex items-start gap-3">
          
          <div>
            <h1>Parametres</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Configuration rapide du tournoi.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-border bg-[#181830] p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2>Frais d'inscription</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Applique aux nouvelles equipes.
            </p>
          </div>
          <div className="flex size-9 items-center justify-center rounded-lg bg-[#252545] text-[#9b6bff]">
            <Banknote className="size-4" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div>
            <Label htmlFor="montant" className="text-sm font-semibold text-foreground">
              Montant ({devise})
            </Label>
            <Input
              id="montant"
              name="montant"
              type="number"
              step="5"
              min="0"
              value={montant}
              onChange={(e) => setMontant(parseFloat(e.target.value) || 0)}
              className="mt-2"
              disabled={submitting}
              required
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            <Save className="size-4" />
            {submitting ? "Sauvegarde..." : "Sauvegarder"}
          </Button>
        </form>

        <div className="mt-4 rounded-lg border border-border bg-[#111128] p-3 text-sm text-muted-foreground">
          Frais actuel : <strong className="text-white">{montant} {devise}</strong>
        </div>
      </section>

      <ResetTournamentButton />
    </div>
  );
}
