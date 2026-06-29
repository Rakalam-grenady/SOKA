"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Banknote, Plus, ShieldCheck, UsersRound } from "lucide-react";
import { toast } from "sonner";

import { listTeamsAction } from "@/app/actions/teams/list";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type { Team } from "@/lib/types";

const statusConfig = {
  paye: {
    label: "Paye",
    className: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  },
  en_cours: {
    label: "En cours",
    className: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  },
  non_paye: {
    label: "Non paye",
    className: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  },
};

function formatAmount(value: number) {
  return new Intl.NumberFormat("fr-FR").format(value);
}

function getPaymentProgress(team: Team) {
  if (!team.frais_inscription) {
    return 0;
  }

  return Math.min(100, Math.round((team.montant_paye / team.frais_inscription) * 100));
}

export default function EquipesPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTeams = async () => {
      const result = await listTeamsAction();

      if (result.success && result.data) {
        setTeams(result.data);
      } else {
        toast.error(result.error || "Erreur lors du chargement des equipes");
      }

      setLoading(false);
    };

    fetchTeams();
  }, []);

  if (loading) {
    return (
      <div className="grid gap-3">
        <div className="h-20 animate-pulse rounded-lg bg-[#181830]" />
        <div className="h-36 animate-pulse rounded-lg bg-[#181830]" />
        <div className="h-36 animate-pulse rounded-lg bg-[#181830]" />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4">
      <section className="">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1>Equipes</h1>
          </div>
          <Link href={ROUTES.ADMIN.TEAMS_NEW}>
            <Button size="icon-lg" aria-label="Nouvelle equipe">
              <Plus className="size-4" />
            </Button>
          </Link>
        </div>
      </section>

      {teams.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {teams.map((team) => {
            const progress = getPaymentProgress(team);
            const status = statusConfig[team.statut_paiement];

            return (
              <article
                key={team.id}
                className="rounded-lg border border-border bg-gray-900 p-4 transition-colors hover:bg-[#1e1e3a]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`${ROUTES.ADMIN.TEAMS}/${team.id}`}
                      className="block truncate text-base font-semibold text-white hover:text-[#7b8fff]"
                    >
                      {team.nom}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatAmount(team.montant_paye)} / {formatAmount(team.frais_inscription)} MGA
                    </p>
                  </div>
                  <span className={`rounded-full border px-2 py-1 text-[11px] font-semibold ${status.className}`}>
                    {status.label}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Banknote className="size-3.5" />
                      Paiement
                    </span>
                    <span className="font-semibold text-[#7b8fff]">{progress}%</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-[#0d0d1a]">
                    <div
                      className="h-full rounded-full bg-linear-to-r from-gray-500 to-gray-900"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <Link href={`${ROUTES.ADMIN.TEAMS}/${team.id}`} className="mt-4 flex">
                  <Button variant="outline" className="w-full justify-between">
                    Voir detail
                    <ArrowRight className="size-4" />
                  </Button>
                </Link>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="rounded-lg border border-dashed border-[#7b8fff]/30 bg-[#181830] p-6 text-center">
          <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-lg bg-[#252545] text-[#7b8fff]">
            <ShieldCheck className="size-5" />
          </div>
          <p className="font-semibold text-white">Aucune equipe inscrite</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Ajoute la premiere equipe pour commencer le tournoi.
          </p>
          <Link href={ROUTES.ADMIN.TEAMS_NEW} className="mt-4 inline-flex">
            <Button>
              <Plus className="size-4" />
              Nouvelle equipe
            </Button>
          </Link>
        </section>
      )}
    </div>
  );
}
