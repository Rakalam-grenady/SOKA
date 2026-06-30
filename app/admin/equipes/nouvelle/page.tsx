"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, UsersRound } from "lucide-react";
import { toast } from "sonner";

import { createTeamAction } from "@/app/actions/teams/create";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROUTES } from "@/lib/constants";
import { getFraisInscriptionAction } from "@/app/actions/config/get";

export default function NouvelleEquipePage() {
  const router = useRouter();
  const [nom, setNom] = useState("");
  const [statutPaiement] = useState<"paye" | "en_cours" | "non_paye">("non_paye");
  const [montantPaye] = useState(0);
  const [isPending, startTransition] = useTransition();

  async function loadConfig() {

  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadConfig();
    startTransition(async () => {

      try {
        const config = await getFraisInscriptionAction();
        if (config.success && config.data) {
          const result = await createTeamAction({
            nom,
            statut_paiement: statutPaiement,
            montant_paye: montantPaye,
            frais_inscription: config.data.montant ?? 1000,
          });

          if (!result.success) {
            toast.error(result.error || "Erreur lors de la creation de l'equipe");
            return;
          }

          toast.success("Equipe creee avec succes");
          router.push(ROUTES.ADMIN.TEAMS);
        } else {
          toast.error(config.error || "Erreur lors du chargement de la configuration");
        }
      } catch (error) {
        console.error("Erreur chargement:", error);
        toast.error("Erreur lors du chargement de la configuration");
      }


    });
  }

  return (
    <div className="mx-auto grid w-full max-w-lg gap-4">
      <Button variant="ghost" className="w-fit px-2" onClick={() => router.back()}>
        <ArrowLeft className="size-4" />
        Retour
      </Button>

      <section className="rounded-lg border border-border bg-[#181830] p-4">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-[#252545] text-[#7b8fff]">
            <UsersRound className="size-4" />
          </div>
          <div>
            <h1>Nouvelle equipe</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Cree une equipe, puis ajoute les joueurs depuis sa fiche.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div>
            <Label htmlFor="nom" className="text-sm font-semibold text-foreground">
              Nom de l'equipe
            </Label>
            <Input
              id="nom"
              name="nom"
              type="text"
              value={nom}
              onChange={(event) => setNom(event.target.value)}
              placeholder="Ex: FC Antady"
              required
              className="mt-2"
            />
            <p className="mt-2 text-xs text-muted-foreground">Le nom doit etre unique.</p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Annuler
            </Button>
            <Button type="submit" disabled={isPending}>
              <Plus className="size-4" />
              {isPending ? "Creation..." : "Creer"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
