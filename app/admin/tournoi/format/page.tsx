"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, GitBranch, Loader2, RotateCcw, Trophy, UsersRound } from "lucide-react";
import { toast } from "sonner";

import {
  getTournamentFormatOverviewAction,
  invalidateTournamentFormatAction,
  selectRecommendedTournamentFormatAction,
  type TournamentFormatOverview,
} from "@/app/actions/tournament/format";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type { TournamentFormatInput } from "@/lib/types/tournament";

function getQualifiedLabel(format: TournamentFormatInput) {
  const parts: string[] = [];

  if (format.qualified_per_pool > 0) {
    parts.push(
      format.qualified_per_pool === 1
        ? "1er de chaque poule"
        : `${format.qualified_per_pool} premiers par poule`
    );
  }

  if (format.best_second_count > 0) {
    parts.push(`${format.best_second_count} meilleur(s) 2e`);
  }

  if (format.best_third_count > 0) {
    parts.push(`${format.best_third_count} meilleur(s) 3e`);
  }

  return parts.join(" + ");
}

function formatDistribution(distribution: number[]) {
  return distribution.join(", ");
}

export default function TournamentFormatPage() {
  const [overview, setOverview] = useState<TournamentFormatOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const recommendedFormat = useMemo(() => overview?.formats[0] ?? null, [overview]);
  const selectedFormatTeamCount = overview?.selectedFormat?.nb_teams ?? null;
  const hasTeamCountChanged =
    selectedFormatTeamCount !== null && selectedFormatTeamCount !== overview?.teamCount;

  const loadOverview = async () => {
    const result = await getTournamentFormatOverviewAction();

    if (result.success && result.data) {
      setOverview(result.data);
    } else {
      toast.error(result.error || "Erreur lors du chargement du format tournoi");
    }

    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleSelectFormat = () => {
    startTransition(async () => {
      const result = await selectRecommendedTournamentFormatAction();

      if (result.success) {
        toast.success("Format du tournoi valide");
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de valider le format");
      }
    });
  };

  const handleInvalidateFormat = () => {
    startTransition(async () => {
      const result = await invalidateTournamentFormatAction();

      if (result.success) {
        toast.success("Format invalide, prediction actualisee");
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible d invalider le format");
      }
    });
  };

  if (loading) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <div className="h-24 animate-pulse rounded-lg bg-[#181818]" />
        <div className="h-64 animate-pulse rounded-lg bg-[#181818]" />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-4">
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1>Format tournoi</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Prediction du format des poules selon les equipes inscrites.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#101010] px-3 py-2 text-sm text-white">
            <UsersRound className="size-4 text-muted-foreground" />
            <span className="font-semibold">{overview?.teamCount ?? 0}</span>
            <span className="text-muted-foreground">equipes</span>
          </div>
        </div>
      </section>

      {overview?.selectedFormat ? (
        <section
          className={`rounded-lg border p-4 ${hasTeamCountChanged
              ? "border-amber-300/20 bg-amber-300/10"
              : "border-emerald-400/20 bg-emerald-400/10"
            }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className={`flex items-center gap-2 ${hasTeamCountChanged ? "text-amber-100" : "text-emerald-200"}`}>
                {hasTeamCountChanged ? <CircleAlert className="size-5" /> : <CheckCircle2 className="size-5" />}
                <p className="font-semibold">
                  {hasTeamCountChanged ? "Format a recalculer" : "Format valide"}
                </p>
              </div>
              <p className={`mt-2 text-sm ${hasTeamCountChanged ? "text-amber-50/80" : "text-emerald-50/80"}`}>
                {overview.selectedFormat.nb_pools} poules, repartition{" "}
                {formatDistribution(overview.selectedFormat.distribution)},{" "}
                {overview.selectedFormat.qualified_total} qualifies.
              </p>
              {hasTeamCountChanged ? (
                <p className="mt-2 text-sm text-amber-50/75">
                  Le format a ete valide avec {selectedFormatTeamCount} equipes, mais il y en a maintenant{" "}
                  {overview.teamCount}. Invalide le format pour relancer la prediction.
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <div
                className={`rounded-lg border bg-black/20 px-3 py-2 text-sm ${hasTeamCountChanged
                    ? "border-amber-300/20 text-amber-50"
                    : "border-emerald-300/20 text-emerald-50"
                  }`}
              >
                {overview.selectedFormat.knockout_label}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleInvalidateFormat}
                disabled={isPending}
                className="w-full sm:w-auto"
              >
                {isPending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                Invalider
              </Button>
              {!hasTeamCountChanged ? (
                <Link href={ROUTES.ADMIN.TOURNAMENT_POOLS} className="w-full sm:w-auto">
                  <Button type="button" className="w-full">
                    Poules
                  </Button>
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {!recommendedFormat ? (
        <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-5">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 text-amber-200" />
            <div>
              <p className="font-semibold text-amber-100">Format non supporte</p>
              <p className="mt-1 text-sm text-amber-50/75">
                Il faut au moins 4 equipes.La prediction automatique est limitee a 32 equipes.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="grid gap-3 lg:grid-cols-[1.3fr_0.7fr]">
          <article className="rounded-lg border border-border bg-gray-900 p-4">

            {
              !overview?.selectedFormat && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-white">
                      <Trophy className="size-5 text-[#9ca3af]" />
                      <h2 className="text-lg font-semibold">Format recommande</h2>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Configuration la plus adaptee pour {recommendedFormat.nb_teams} equipes.
                    </p>
                  </div>
                  <Button type="button" onClick={handleSelectFormat} disabled={isPending}>
                    {isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                    Valider
                  </Button>
                </div>
              )
            }

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
                <p className="text-xs text-muted-foreground">Poules</p>
                <p className="mt-1 text-2xl font-semibold text-white">{recommendedFormat.nb_pools}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
                <p className="text-xs text-muted-foreground">Repartition</p>
                <p className="mt-1 text-2xl font-semibold text-white">
                  {formatDistribution(recommendedFormat.distribution)}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
                <p className="text-xs text-muted-foreground">Qualifies KO</p>
                <p className="mt-1 text-2xl font-semibold text-white">{recommendedFormat.qualified_total}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
                <p className="text-xs text-muted-foreground">Arbre</p>
                <p className="mt-1 text-sm font-semibold text-white">{recommendedFormat.knockout_label}</p>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-white/10 bg-[#101010] p-3">
              <p className="text-xs text-muted-foreground">Regle de qualification</p>
              <p className="mt-1 text-sm font-medium text-white">{getQualifiedLabel(recommendedFormat)}</p>
            </div>
          </article>

          <aside className="rounded-lg border border-border bg-gray-900 p-4">
            <div className="flex items-center gap-2 text-white">
              <GitBranch className="size-5 text-[#9ca3af]" />
              <h2 className="text-lg font-semibold">Suite</h2>
            </div>
            <div className="mt-4 grid gap-3 text-sm">
              <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
                <p className="font-semibold text-white">1. Valider le format</p>
                <p className="mt-1 text-muted-foreground">Enregistre la configuration du tournoi.</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
                <p className="font-semibold text-white">2. Generer les poules</p>
                <p className="mt-1 text-muted-foreground">Creation des poules vides selon la repartition.</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
                <p className="font-semibold text-white">3. Organiser les equipes</p>
                <p className="mt-1 text-muted-foreground">Assignation manuelle avant validation finale.</p>
              </div>
            </div>
          </aside>
        </section>
      )}
    </div>
  );
}
