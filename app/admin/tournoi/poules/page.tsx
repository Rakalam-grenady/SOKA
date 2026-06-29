"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CircleAlert,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";

import {
  assignTeamToPoolAction,
  generatePoolsAction,
  getPoolsOverviewAction,
  unlockPoolsAction,
  unassignTeamFromPoolAction,
  validatePoolsAction,
} from "@/app/actions/tournament/pools";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type { PoolsOverview } from "@/lib/services/tournament-pools.service";
import type { Team } from "@/lib/types/team";

function getPaymentLabel(status: Team["statut_paiement"]) {
  if (status === "paye") {
    return "Paye";
  }

  if (status === "en_cours") {
    return "En cours";
  }

  return "Non paye";
}

export default function TournamentPoolsPage() {
  const [overview, setOverview] = useState<PoolsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();

  const poolsValidated = overview?.state?.pools_validated ?? false;
  const canGeneratePools = Boolean(overview?.state?.format_validated && overview?.selectedFormat);
  const canValidatePools = useMemo(() => {
    if (!overview || poolsValidated || overview.pools.length === 0) {
      return false;
    }

    return (
      overview.unassignedTeams.length === 0 &&
      overview.pools.every((pool) => pool.teams.length === pool.expected_teams_count)
    );
  }, [overview, poolsValidated]);

  const loadOverview = async () => {
    const result = await getPoolsOverviewAction();

    if (result.success && result.data) {
      setOverview(result.data);
    } else {
      toast.error(result.error || "Erreur lors du chargement des poules");
    }

    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const runAction = (action: () => Promise<{ success: boolean; error?: string }>, successMessage: string) => {
    startTransition(async () => {
      const result = await action();

      if (result.success) {
        toast.success(successMessage);
        await loadOverview();
      } else {
        toast.error(result.error || "Action impossible");
      }
    });
  };

  if (loading) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-4">
        <div className="h-24 animate-pulse rounded-lg bg-[#181818]" />
        <div className="h-72 animate-pulse rounded-lg bg-[#181818]" />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-4">
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1>Poules</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Generation des poules et organisation manuelle des equipes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.ADMIN.TOURNAMENT_FORMAT}>
              <Button type="button" variant="outline">
                Format
              </Button>
            </Link>
            <Button
              type="button"
              onClick={() => runAction(generatePoolsAction, "Poules generees")}
              disabled={!canGeneratePools || poolsValidated || isPending}
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <Shuffle className="size-4" />}
              Generer
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => runAction(validatePoolsAction, "Poules validees")}
              disabled={!canValidatePools || isPending}
            >
              <ShieldCheck className="size-4" />
              Valider
            </Button>
          </div>
        </div>
      </section>

      {!overview?.selectedFormat ? (
        <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-5">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 text-amber-200" />
            <div>
              <p className="font-semibold text-amber-100">Format requis</p>
              <p className="mt-1 text-sm text-amber-50/75">
                Valide d'abord le format du tournoi avant de generer les poules.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {poolsValidated ? (
        <section className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-emerald-200">
                <CheckCircle2 className="size-5" />
                <p className="font-semibold">Poules validees</p>
              </div>
              <p className="mt-2 text-sm text-emerald-50/80">
                L'organisation est verrouillee. La prochaine etape sera la generation des matchs de poule.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => runAction(unlockPoolsAction, "Poules deverrouillees")}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
              Deverrouiller
            </Button>
            <Link href={ROUTES.ADMIN.TOURNAMENT_MATCHES} className="w-full sm:w-auto">
              <Button type="button" className="w-full">
                Matchs
              </Button>
            </Link>
          </div>
        </section>
      ) : null}

      {overview?.selectedFormat ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Equipes</p>
            <p className="mt-1 text-2xl font-semibold text-white">{overview.teams.length}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Poules prevues</p>
            <p className="mt-1 text-2xl font-semibold text-white">{overview.selectedFormat.nb_pools}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Repartition</p>
            <p className="mt-1 text-2xl font-semibold text-white">
              {overview.selectedFormat.distribution.join(", ")}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Non assignees</p>
            <p className="mt-1 text-2xl font-semibold text-white">{overview.unassignedTeams.length}</p>
          </div>
        </section>
      ) : null}

      {overview?.pools.length === 0 && overview.selectedFormat ? (
        <section className="rounded-lg border border-dashed border-white/15 bg-gray-900 p-6 text-center">
          <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-lg bg-[#252525] text-white">
            <Shuffle className="size-5" />
          </div>
          <p className="font-semibold text-white">Aucune poule generee</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Genere les poules pour commencer le tirage manuel.
          </p>
        </section>
      ) : null}

      {overview?.pools.length ? (
        <section className="grid gap-4 xl:grid-cols-[0.9fr_1.4fr]">

       
              <aside className={`${!poolsValidated ? '' : 'hidden sm:block'} rounded-lg border border-border bg-gray-900 p-4`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-white">
                    <UsersRound className="size-5 text-[#9ca3af]" />
                    <h2 className="text-lg font-semibold">Equipes libres</h2>
                  </div>
                  <span className="rounded-full border border-white/10 px-2 py-1 text-xs text-muted-foreground">
                    {overview.unassignedTeams.length}
                  </span>
                </div>

                <div className="mt-4 grid gap-2">
                  {overview.unassignedTeams.length === 0 ? (
                    <p className="rounded-lg border border-white/10 bg-[#101010] p-3 text-sm text-muted-foreground">
                      Toutes les equipes sont assignees.
                    </p>
                  ) : (
                    overview.unassignedTeams.map((team) => (
                      <article key={team.id} className="rounded-lg border border-white/10 bg-[#101010] p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">{team.nom}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{getPaymentLabel(team.statut_paiement)}</p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {overview.pools.map((pool) => {
                            const isFull = pool.teams.length >= pool.expected_teams_count;

                            return (
                              <Button
                                key={pool.id}
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isPending || poolsValidated || isFull}
                                onClick={() =>
                                  runAction(
                                    () => assignTeamToPoolAction(team.id, pool.id),
                                    `${team.nom} ajoutee dans ${pool.nom}`
                                  )
                                }
                              >
                                <Plus className="size-3.5" />
                                {pool.nom.replace("Poule ", "")}
                              </Button>
                            );
                          })}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </aside>

          

          <section className="grid gap-3 md:grid-cols-2">
            {overview.pools.map((pool) => {
              const remaining = pool.expected_teams_count - pool.teams.length;

              return (
                <article key={pool.id} className="rounded-lg border border-border bg-gray-900 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-white">{pool.nom}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {pool.teams.length}/{pool.expected_teams_count} equipes
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-1 text-xs ${remaining === 0
                        ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
                        : "border-amber-300/20 bg-amber-300/10 text-amber-100"
                        }`}
                    >
                      {remaining === 0 ? "Complete" : `${remaining} place(s)`}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2">
                    {pool.teams.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-white/10 p-3 text-sm text-muted-foreground">
                        Aucune equipe dans cette poule.
                      </p>
                    ) : (
                      pool.teams.map((poolTeam) => (
                        <div
                          key={poolTeam.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#101010] p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-white">{poolTeam.team.nom}</p>
                            <p className="text-xs text-muted-foreground">
                              Position {poolTeam.position} · {getPaymentLabel(poolTeam.team.statut_paiement)}
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="outline"
                            aria-label={`Retirer ${poolTeam.team.nom}`}
                            disabled={isPending || poolsValidated}
                            onClick={() =>
                              runAction(
                                () => unassignTeamFromPoolAction(poolTeam.team_id),
                                `${poolTeam.team.nom} retiree`
                              )
                            }
                          >
                            <RotateCcw className="size-3.5" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </section>
      ) : null}
    </div>
  );
}
