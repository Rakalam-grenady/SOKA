"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, CheckCircle2, CircleAlert, Loader2, Play, Repeat2, RotateCcw, Save, Swords, X } from "lucide-react";
import { toast } from "sonner";

import {
  finishMatchAction,
  generateGroupMatchesAction,
  getMatchesOverviewAction,
  resetGroupMatchesAction,
  startMatchAction,
} from "@/app/actions/tournament/matches";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type { MatchesOverview, MatchWithTeams } from "@/lib/services/tournament-matches.service";
import type { MatchStatus } from "@/lib/types/tournament";

const statusConfig: Record<MatchStatus, { label: string; className: string }> = {
  a_venir: {
    label: "A venir",
    className: "border-white/10 bg-white/5 text-muted-foreground",
  },
  en_cours: {
    label: "En cours",
    className: "border-amber-300/20 bg-amber-300/10 text-amber-100",
  },
  termine: {
    label: "Termine",
    className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
  },
  annule: {
    label: "Annule",
    className: "border-rose-400/20 bg-rose-400/10 text-rose-200",
  },
};

function getMatchTitle(match: MatchWithTeams) {
  return `${match.team_a?.nom ?? "Equipe A"} vs ${match.team_b?.nom ?? "Equipe B"}`;
}

export default function TournamentMatchesPage() {
  const [overview, setOverview] = useState<MatchesOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [roundTrip, setRoundTrip] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<MatchWithTeams | null>(null);
  const [scoreA, setScoreA] = useState("0");
  const [scoreB, setScoreB] = useState("0");

  const groupMatches = useMemo(
    () => overview?.matches.filter((match) => match.phase === "poule") ?? [],
    [overview]
  );
  const matchesByPool = useMemo(() => {
    if (!overview) {
      return [];
    }

    return overview.pools.map((pool) => ({
      pool,
      matches: groupMatches.filter((match) => match.pool_id === pool.id),
    }));
  }, [groupMatches, overview]);
  const poolsValidated = overview?.state?.pools_validated ?? false;
  const matchesGenerated = overview?.state?.group_matches_generated ?? false;
  const canGenerate = poolsValidated && !matchesGenerated && groupMatches.length === 0;
  const canResetMatches = groupMatches.length > 0 && groupMatches.every((match) => match.statut === "a_venir");
  const runningMatch = groupMatches.find((match) => match.statut === "en_cours") ?? null;

  const loadOverview = async () => {
    const result = await getMatchesOverviewAction();

    if (result.success && result.data) {
      setOverview(result.data);
    } else {
      toast.error(result.error || "Erreur lors du chargement des matchs");
    }

    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleGenerateMatches = () => {
    startTransition(async () => {
      const result = await generateGroupMatchesAction(roundTrip);

      if (result.success) {
        toast.success("Matchs de poule generes");
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de generer les matchs");
      }
    });
  };

  const handleResetMatches = () => {
    startTransition(async () => {
      const result = await resetGroupMatchesAction();

      if (result.success) {
        toast.success("Matchs supprimes, tu peux regenerer");
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de revenir en arriere");
      }
    });
  };

  const openMatchModal = (match: MatchWithTeams) => {
    setSelectedMatch(match);
    setScoreA(String(match.score_a ?? 0));
    setScoreB(String(match.score_b ?? 0));
  };

  const handleStartMatch = () => {
    if (!selectedMatch) {
      return;
    }

    startTransition(async () => {
      const result = await startMatchAction(selectedMatch.id);

      if (result.success) {
        toast.success("Match lance");
        await loadOverview();
        setSelectedMatch((current) => (current ? { ...current, statut: "en_cours" } : current));
      } else {
        toast.error(result.error || "Impossible de lancer le match");
      }
    });
  };

  const handleFinishMatch = () => {
    if (!selectedMatch) {
      return;
    }

    const parsedScoreA = Number(scoreA);
    const parsedScoreB = Number(scoreB);

    if (!Number.isInteger(parsedScoreA) || !Number.isInteger(parsedScoreB) || parsedScoreA < 0 || parsedScoreB < 0) {
      toast.error("Les scores doivent etre des entiers positifs");
      return;
    }

    startTransition(async () => {
      const result = await finishMatchAction(selectedMatch.id, parsedScoreA, parsedScoreB);

      if (result.success) {
        toast.success("Match termine");
        setSelectedMatch(null);
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de terminer le match");
      }
    });
  };

  const updateScore = (side: "a" | "b", direction: 1 | -1) => {
    const setter = side === "a" ? setScoreA : setScoreB;
    const currentValue = side === "a" ? scoreA : scoreB;
    const nextValue = Math.max(0, Number(currentValue) + direction);

    setter(String(Number.isFinite(nextValue) ? nextValue : 0));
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
            <h1>Matchs</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Generation du calendrier des matchs de poule sur un seul terrain.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.ADMIN.TOURNAMENT_POOLS}>
              <Button type="button" variant="outline">
                Poules
              </Button>
            </Link>
            <Link href={ROUTES.ADMIN.TOURNAMENT_STANDINGS}>
              <Button type="button" variant="outline">
                Classements
              </Button>
            </Link>
            <Button type="button" disabled={!canGenerate || isPending} onClick={handleGenerateMatches}>
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <CalendarDays className="size-4" />}
              Generer
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!canResetMatches || isPending}
              onClick={handleResetMatches}
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
              Reorganiser match
            </Button>
          </div>
        </div>
      </section>

      {!poolsValidated ? (
        <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-5">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 text-amber-200" />
            <div>
              <p className="font-semibold text-amber-100">Poules requises</p>
              <p className="mt-1 text-sm text-amber-50/75">
                Valide les poules avant de generer le calendrier des matchs.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {runningMatch ? (
        <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-amber-100">Match en cours sur le terrain</p>
              <p className="mt-1 text-sm text-amber-50/75">{getMatchTitle(runningMatch)}</p>
            </div>
            <Button type="button" variant="outline" onClick={() => openMatchModal(runningMatch)}>
              <Play className="size-4" />
              Reprendre
            </Button>
          </div>
        </section>
      ) : null}

      {canGenerate ? (
        <section className="rounded-lg border border-border bg-gray-900 p-4">
          <div className="flex items-center gap-2 text-white">
            <Swords className="size-5 text-[#9ca3af]" />
            <h2 className="text-lg font-semibold">Type de confrontation</h2>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setRoundTrip(false)}
              className={`rounded-lg border p-4 text-left transition-colors ${
                !roundTrip
                  ? "border-white/25 bg-[#242424] text-white"
                  : "border-white/10 bg-[#101010] text-muted-foreground hover:bg-[#181818]"
              }`}
            >
              <CheckCircle2 className="mb-3 size-5" />
              <p className="font-semibold">Match aller simple</p>
              <p className="mt-1 text-sm opacity-80">Chaque equipe rencontre chaque adversaire une seule fois.</p>
            </button>
            <button
              type="button"
              onClick={() => setRoundTrip(true)}
              className={`rounded-lg border p-4 text-left transition-colors ${
                roundTrip
                  ? "border-white/25 bg-[#242424] text-white"
                  : "border-white/10 bg-[#101010] text-muted-foreground hover:bg-[#181818]"
              }`}
            >
              <Repeat2 className="mb-3 size-5" />
              <p className="font-semibold">Aller-retour</p>
              <p className="mt-1 text-sm opacity-80">Chaque duel est cree deux fois avec les equipes inversees.</p>
            </button>
          </div>
        </section>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
          <p className="text-xs text-muted-foreground">Poules</p>
          <p className="mt-1 text-2xl font-semibold text-white">{overview?.pools.length ?? 0}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
          <p className="text-xs text-muted-foreground">Matchs de poule</p>
          <p className="mt-1 text-2xl font-semibold text-white">{groupMatches.length}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
          <p className="text-xs text-muted-foreground">Terrain</p>
          <p className="mt-1 text-2xl font-semibold text-white">1</p>
        </div>
      </section>

      {groupMatches.length === 0 ? (
        <section className="rounded-lg border border-dashed border-white/15 bg-gray-900 p-6 text-center">
          <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-lg bg-[#252525] text-white">
            <CalendarDays className="size-5" />
          </div>
          <p className="font-semibold text-white">Aucun match genere</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Choisis le type de confrontation puis genere le calendrier.
          </p>
        </section>
      ) : (
        <section className="grid gap-4">
          {matchesByPool.map(({ pool, matches }) => (
            <article key={pool.id} className="rounded-lg border border-border bg-gray-900 p-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">{pool.nom}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {matches.length} match(s) - {pool.teams.length} equipes
                  </p>
                </div>
               
              </div>

              <div className="mt-4 grid gap-2">
                {matches.map((match) => {
                  const status = statusConfig[match.statut];

                  return (
                    <div key={match.id} className="rounded-lg border border-white/10 bg-[#101010] p-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-xs text-muted-foreground">
                              #{match.ordre_match}
                            </span>
                            <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-xs text-muted-foreground">
                              {match.leg === 2 ? "Retour" : "Aller"}
                            </span>
                            <span className={`rounded-full border px-2 py-1 text-xs ${status.className}`}>
                              {status.label}
                            </span>
                          </div>
                          <p className="mt-3 truncate text-base font-semibold text-white">{getMatchTitle(match)}</p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={
                            match.statut === "termine" ||
                            Boolean(runningMatch && runningMatch.id !== match.id)
                          }
                          onClick={() => openMatchModal(match)}
                        >
                          <Play className="size-4" />
                          Jouer
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </section>
      )}

      {selectedMatch ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-3 py-6 backdrop-blur-sm">
          <section className="w-full max-w-xl rounded-lg border border-white/10 bg-[#111111] p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/10 bg-[#1b1b1b] px-2 py-1 text-xs text-muted-foreground">
                    #{selectedMatch.ordre_match}
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#1b1b1b] px-2 py-1 text-xs text-muted-foreground">
                    {selectedMatch.pool?.nom ?? "Poule"}
                  </span>
                  <span className={`rounded-full border px-2 py-1 text-xs ${statusConfig[selectedMatch.statut].className}`}>
                    {statusConfig[selectedMatch.statut].label}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-white">Live match</h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                aria-label="Fermer"
                onClick={() => setSelectedMatch(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <div className="min-w-0 rounded-lg border border-white/10 bg-[#181818] p-3">
                <p className="truncate text-center text-sm font-semibold text-white">
                  {selectedMatch.team_a?.nom ?? "Equipe A"}
                </p>
                <div className="mt-4 grid grid-cols-[44px_1fr_44px] items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    aria-label="Diminuer score equipe A"
                    onClick={() => updateScore("a", -1)}
                  >
                    -
                  </Button>
                  <div className="rounded-lg border border-white/10 bg-black/25 py-3 text-center text-4xl font-semibold text-white">
                    {scoreA}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    aria-label="Augmenter score equipe A"
                    onClick={() => updateScore("a", 1)}
                  >
                    +
                  </Button>
                </div>
              </div>

              <div className="text-center text-sm font-semibold text-muted-foreground">VS</div>

              <div className="min-w-0 rounded-lg border border-white/10 bg-[#181818] p-3">
                <p className="truncate text-center text-sm font-semibold text-white">
                  {selectedMatch.team_b?.nom ?? "Equipe B"}
                </p>
                <div className="mt-4 grid grid-cols-[44px_1fr_44px] items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    aria-label="Diminuer score equipe B"
                    onClick={() => updateScore("b", -1)}
                  >
                    -
                  </Button>
                  <div className="rounded-lg border border-white/10 bg-black/25 py-3 text-center text-4xl font-semibold text-white">
                    {scoreB}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    aria-label="Augmenter score equipe B"
                    onClick={() => updateScore("b", 1)}
                  >
                    +
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-5">
              {selectedMatch.statut === "a_venir" ? (
                <Button type="button" disabled={isPending} onClick={handleStartMatch} className="w-full">
                  {isPending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
                  Lancer le match
                </Button>
              ) : (
                <Button type="button" disabled={isPending} onClick={handleFinishMatch} className="w-full">
                  {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  Terminer le match
                </Button>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
