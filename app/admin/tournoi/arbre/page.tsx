"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, GitBranch, Loader2, Play, Repeat2, Save, Trophy, X } from "lucide-react";
import { toast } from "sonner";

import {
  generateBracketAction,
  getBracketOverviewAction,
  reorganizeBracketRoundAction,
  resetBracketAction,
} from "@/app/actions/tournament/bracket";
import {
  finishMatchAction,
  startMatchAction,
} from "@/app/actions/tournament/matches";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type { BracketMatch, BracketOverview } from "@/lib/services/tournament-bracket.service";
import type { MatchPhase, MatchStatus } from "@/lib/types/tournament";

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

function getMatchTitle(match: BracketMatch) {
  return `${match.team_a?.nom ?? "A determiner"} vs ${match.team_b?.nom ?? "A determiner"}`;
}

export default function TournamentBracketPage() {
  const [overview, setOverview] = useState<BracketOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [roundTrip, setRoundTrip] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedMatch, setSelectedMatch] = useState<BracketMatch | null>(null);
  const [scoreA, setScoreA] = useState("0");
  const [scoreB, setScoreB] = useState("0");
  const [showPenaltyModal, setShowPenaltyModal] = useState(false);
  const [penaltyScoreA, setPenaltyScoreA] = useState("0");
  const [penaltyScoreB, setPenaltyScoreB] = useState("0");

  const bracketMatches = useMemo(
    () => overview?.rounds.flatMap((round) => round.matches) ?? [],
    [overview]
  );
  const runningMatch = bracketMatches.find((match) => match.statut === "en_cours") ?? null;
  const canGenerate = Boolean(overview?.state?.group_stage_finished && !overview?.state?.knockout_generated);
  const canResetBracket = bracketMatches.length > 0 && bracketMatches.every((match) => match.statut === "a_venir");

  const loadOverview = async () => {
    const result = await getBracketOverviewAction();

    if (result.success && result.data) {
      setOverview(result.data);
    } else {
      toast.error(result.error || "Erreur lors du chargement de l arbre");
    }

    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleGenerate = () => {
    startTransition(async () => {
      const result = await generateBracketAction(roundTrip);

      if (result.success) {
        toast.success("Arbre final genere");
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de generer l arbre");
      }
    });
  };

  const handleResetBracket = () => {
    startTransition(async () => {
      const result = await resetBracketAction();

      if (result.success) {
        toast.success("Arbre supprime, tu peux regenerer");
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de reorganiser l arbre");
      }
    });
  };

  const canReorganizeRound = (phase: MatchPhase) => {
    const phaseOrder: MatchPhase[] = ["huitieme", "quart", "demi", "finale"];
    const phaseIndex = phaseOrder.indexOf(phase);
    const roundMatches = bracketMatches.filter((match) => match.phase === phase);
    const nextRoundMatches = bracketMatches.filter(
      (match) => phaseOrder.indexOf(match.phase) > phaseIndex
    );

    return (
      roundMatches.length > 0 &&
      roundMatches.every(
        (match) => match.statut === "a_venir" && Boolean(match.team_a_id) && Boolean(match.team_b_id)
      ) &&
      nextRoundMatches.every((match) => match.statut === "a_venir")
    );
  };

  const handleReorganizeRound = (phase: MatchPhase, label: string) => {
    const confirmed = window.confirm(
      `Reorganiser ${label} ? Les equipes des tours suivants seront videes puis recalculees apres les nouveaux vainqueurs.`
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await reorganizeBracketRoundAction(phase);

      if (result.success) {
        toast.success(`${label} reorganise`);
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de reorganiser ce tour");
      }
    });
  };

  const openMatchModal = (match: BracketMatch) => {
    setSelectedMatch(match);
    setScoreA(String(match.score_a ?? 0));
    setScoreB(String(match.score_b ?? 0));
    setPenaltyScoreA(String(match.penalty_score_a ?? 0));
    setPenaltyScoreB(String(match.penalty_score_b ?? 0));
    setShowPenaltyModal(false);
  };

  const updateScore = (side: "a" | "b", direction: 1 | -1) => {
    const setter = side === "a" ? setScoreA : setScoreB;
    const currentValue = side === "a" ? scoreA : scoreB;
    const nextValue = Math.max(0, Number(currentValue) + direction);

    setter(String(Number.isFinite(nextValue) ? nextValue : 0));
  };

  const handleStartMatch = () => {
    if (!selectedMatch) return;

    startTransition(async () => {
      const result = await startMatchAction(selectedMatch.id);

      if (result.success) {
        toast.success("Match lance");
        setSelectedMatch((current) => (current ? { ...current, statut: "en_cours" } : current));
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de lancer le match");
      }
    });
  };

  const handleFinishMatch = () => {
    if (!selectedMatch) return;

    const parsedScoreA = Number(scoreA);
    const parsedScoreB = Number(scoreB);

    if (!Number.isInteger(parsedScoreA) || !Number.isInteger(parsedScoreB) || parsedScoreA < 0 || parsedScoreB < 0) {
      toast.error("Les scores doivent etre des entiers positifs");
      return;
    }

    if (shouldAskPenalties(selectedMatch, parsedScoreA, parsedScoreB)) {
      setPenaltyScoreA(String(selectedMatch.penalty_score_a ?? 0));
      setPenaltyScoreB(String(selectedMatch.penalty_score_b ?? 0));
      setShowPenaltyModal(true);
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

  const handleFinishWithPenalties = () => {
    if (!selectedMatch) return;

    const parsedScoreA = Number(scoreA);
    const parsedScoreB = Number(scoreB);
    const parsedPenaltyA = Number(penaltyScoreA);
    const parsedPenaltyB = Number(penaltyScoreB);

    if (
      !Number.isInteger(parsedPenaltyA) ||
      !Number.isInteger(parsedPenaltyB) ||
      parsedPenaltyA < 0 ||
      parsedPenaltyB < 0
    ) {
      toast.error("Les tirs au but doivent etre des entiers positifs");
      return;
    }

    if (parsedPenaltyA === parsedPenaltyB) {
      toast.error("Les tirs au but doivent designer un vainqueur");
      return;
    }

    startTransition(async () => {
      const result = await finishMatchAction(
        selectedMatch.id,
        parsedScoreA,
        parsedScoreB,
        parsedPenaltyA,
        parsedPenaltyB
      );

      if (result.success) {
        toast.success("Match termine apres tirs au but");
        setSelectedMatch(null);
        setShowPenaltyModal(false);
        await loadOverview();
      } else {
        toast.error(result.error || "Impossible de terminer le match");
      }
    });
  };

  const closeMatchModal = () => {
    setSelectedMatch(null);
    setShowPenaltyModal(false);
  };

  const shouldAskPenalties = (match: BracketMatch, nextScoreA: number, nextScoreB: number) => {
    if (!match.slot || match.phase === "poule" || !match.team_a_id || !match.team_b_id) {
      return false;
    }

    const tieMatches = bracketMatches.filter(
      (candidate) => candidate.phase === match.phase && candidate.slot === match.slot
    );
    const otherMatches = tieMatches.filter((candidate) => candidate.id !== match.id);

    if (otherMatches.some((candidate) => candidate.statut !== "termine")) {
      return false;
    }

    const totals = new Map<string, number>();

    for (const candidate of otherMatches) {
      if (
        !candidate.team_a_id ||
        !candidate.team_b_id ||
        candidate.score_a === null ||
        candidate.score_b === null
      ) {
        return false;
      }

      totals.set(candidate.team_a_id, (totals.get(candidate.team_a_id) ?? 0) + candidate.score_a);
      totals.set(candidate.team_b_id, (totals.get(candidate.team_b_id) ?? 0) + candidate.score_b);
    }

    totals.set(match.team_a_id, (totals.get(match.team_a_id) ?? 0) + nextScoreA);
    totals.set(match.team_b_id, (totals.get(match.team_b_id) ?? 0) + nextScoreB);

    return (totals.get(match.team_a_id) ?? 0) === (totals.get(match.team_b_id) ?? 0);
  };

  const updatePenaltyScore = (side: "a" | "b", direction: 1 | -1) => {
    const setter = side === "a" ? setPenaltyScoreA : setPenaltyScoreB;
    const currentValue = side === "a" ? penaltyScoreA : penaltyScoreB;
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
            <h1>Arbre final</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Phase a elimination directe, mise a jour automatiquement apres chaque vainqueur.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Les 1ers de poule sont places contre des 2es ou meilleurs 3es d'autres poules autant que possible.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.ADMIN.TOURNAMENT_QUALIFIERS}>
              <Button type="button" variant="outline">
                Qualifies
              </Button>
            </Link>
            <Button type="button" disabled={!canGenerate || isPending} onClick={handleGenerate}>
              {isPending ? <Loader2 className="size-4 animate-spin" /> : <GitBranch className="size-4" />}
              Generer
            </Button>
            <Button type="button" variant="outline" disabled={!canResetBracket || isPending} onClick={handleResetBracket}>
              Reorganiser arbre
            </Button>
          </div>
        </div>
      </section>

      {canGenerate ? (
        <section className="rounded-lg border border-border bg-gray-900 p-4">
          <div className="flex items-center gap-2 text-white">
            <Repeat2 className="size-5 text-[#9ca3af]" />
            <h2 className="text-lg font-semibold">Format des tours KO</h2>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setRoundTrip(false)}
              className={`rounded-lg border p-4 text-left transition-colors ${
                !roundTrip ? "border-white/25 bg-[#242424] text-white" : "border-white/10 bg-[#101010] text-muted-foreground"
              }`}
            >
              <p className="font-semibold">Aller simple</p>
              <p className="mt-1 text-sm opacity-80">Chaque duel se joue sur un seul match.</p>
            </button>
            <button
              type="button"
              onClick={() => setRoundTrip(true)}
              className={`rounded-lg border p-4 text-left transition-colors ${
                roundTrip ? "border-white/25 bg-[#242424] text-white" : "border-white/10 bg-[#101010] text-muted-foreground"
              }`}
            >
              <p className="font-semibold">Aller-retour</p>
              <p className="mt-1 text-sm opacity-80">Tous les tours sauf la finale se jouent en deux manches.</p>
            </button>
          </div>
        </section>
      ) : null}

      {runningMatch ? (
        <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-amber-100">Match en cours</p>
              <p className="mt-1 text-sm text-amber-50/75">{getMatchTitle(runningMatch)}</p>
            </div>
            <Button type="button" variant="outline" onClick={() => openMatchModal(runningMatch)}>
              <Play className="size-4" />
              Reprendre
            </Button>
          </div>
        </section>
      ) : null}

      {bracketMatches.length === 0 ? (
        <section className="rounded-lg border border-dashed border-white/15 bg-gray-900 p-6 text-center">
          <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-lg bg-[#252525] text-white">
            <GitBranch className="size-5" />
          </div>
          <p className="font-semibold text-white">Aucun arbre genere</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Genere l'arbre apres validation des qualifies.
          </p>
        </section>
      ) : (
        <section className="overflow-x-auto pb-2">
          <div className="flex min-w-[920px] items-stretch gap-0">
            {overview?.rounds.map((round, roundIndex) => (
              <div key={round.phase} className="flex items-stretch">
                <article className="w-[280px] rounded-lg border border-border  bg-gray-200 p-2">
                  <div className="flex items-center gap-2 text-black">
                    <Trophy className="size-5 shrink-0" />
                    <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{round.label}</h2>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canReorganizeRound(round.phase) || isPending}
                      onClick={() => handleReorganizeRound(round.phase, round.label)}
                    >
                      Reorganiser
                    </Button>
                  </div>
                  <div
                    className="mt-4 grid gap-3"
                    style={{
                      paddingTop: `${roundIndex * 22}px`,
                      paddingBottom: `${roundIndex * 22}px`,
                    }}
                  >
                    {round.matches.map((match) => {
                      const status = statusConfig[match.statut];

                      return (
                        <div key={match.id} className="relative rounded-lg border border-white/10 bg-[#101010] p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-2">
                              <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-xs text-muted-foreground">
                                {match.slot}
                              </span>
                              <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-xs text-muted-foreground">
                                {match.leg === 2 ? "Retour" : "Aller"}
                              </span>
                            </div>
                            <span className={`rounded-full border px-2 py-1 text-xs ${status.className}`}>
                              {status.label}
                            </span>
                          </div>
                          <div className="mt-3 grid gap-2 text-sm">
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-black/20 px-3 py-2">
                              <span className="truncate text-white">{match.team_a?.nom ?? "A determiner"}</span>
                              <span className="font-semibold text-white">
                                {match.score_a ?? "-"}
                                {match.penalty_score_a !== null && match.penalty_score_a !== undefined ? (
                                  <span className="ml-1 text-xs text-amber-100">({match.penalty_score_a})</span>
                                ) : null}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-black/20 px-3 py-2">
                              <span className="truncate text-white">{match.team_b?.nom ?? "A determiner"}</span>
                              <span className="font-semibold text-white">
                                {match.score_b ?? "-"}
                                {match.penalty_score_b !== null && match.penalty_score_b !== undefined ? (
                                  <span className="ml-1 text-xs text-amber-100">({match.penalty_score_b})</span>
                                ) : null}
                              </span>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            className="mt-3 w-full"
                            disabled={
                              match.statut === "termine" ||
                              !match.team_a_id ||
                              !match.team_b_id ||
                              Boolean(runningMatch && runningMatch.id !== match.id)
                            }
                            onClick={() => openMatchModal(match)}
                          >
                            <Play className="size-4" />
                            Jouer
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </article>

                {roundIndex < (overview?.rounds.length ?? 0) - 1 ? (
                  <div className="flex w-16 items-center justify-center">
                    <div className="relative h-full w-full">
                      <div className="absolute left-0 top-1/2 h-px w-full bg-white/20" />
                      <ArrowRight className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 bg-[#101010] p-1 text-muted-foreground" />
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      )}

      {selectedMatch ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-3 py-6 backdrop-blur-sm">
          <section className="w-full max-w-xl rounded-lg border border-white/10 bg-[#111111] p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/10 bg-[#1b1b1b] px-2 py-1 text-xs text-muted-foreground">
                    {selectedMatch.slot}
                  </span>
                  <span className={`rounded-full border px-2 py-1 text-xs ${statusConfig[selectedMatch.statut].className}`}>
                    {statusConfig[selectedMatch.statut].label}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-white">Live match</h2>
              </div>
              <Button type="button" variant="outline" size="icon-lg" aria-label="Fermer" onClick={closeMatchModal}>
                <X className="size-4" />
              </Button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              {(["a", "b"] as const).map((side) => {
                const teamName = side === "a" ? selectedMatch.team_a?.nom : selectedMatch.team_b?.nom;
                const score = side === "a" ? scoreA : scoreB;

                return (
                  <div key={side} className="min-w-0 rounded-lg border border-white/10 bg-[#181818] p-3">
                    <p className="truncate text-center text-sm font-semibold text-white">{teamName ?? "A determiner"}</p>
                    <div className="mt-4 grid grid-cols-[44px_1fr_44px] items-center gap-2">
                      <Button type="button" variant="outline" size="icon-lg" onClick={() => {
                        const setter = side === "a" ? setScoreA : setScoreB;
                        setter(String(Math.max(0, Number(score) - 1)));
                      }}>
                        -
                      </Button>
                      <div className="rounded-lg border border-white/10 bg-black/25 py-3 text-center text-4xl font-semibold text-white">
                        {score}
                      </div>
                      <Button type="button" variant="outline" size="icon-lg" onClick={() => {
                        const setter = side === "a" ? setScoreA : setScoreB;
                        setter(String(Number(score) + 1));
                      }}>
                        +
                      </Button>
                    </div>
                  </div>
                );
              })}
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

      {selectedMatch && showPenaltyModal ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 px-3 py-6 backdrop-blur-sm">
          <section className="w-full max-w-xl rounded-lg border border-amber-300/20 bg-[#111111] p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2 py-1 text-xs text-amber-100">
                  Egalite en phase K.O
                </span>
                <h2 className="mt-3 text-xl font-semibold text-white">Seance de tirs au but</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Le score total est a egalite. Les tirs au but doivent designer le vainqueur.
                </p>
              </div>
              <Button type="button" variant="outline" size="icon-lg" aria-label="Retour au score" onClick={() => setShowPenaltyModal(false)}>
                <X className="size-4" />
              </Button>
            </div>

            <div className="mt-5 rounded-lg border border-white/10 bg-[#181818] p-3">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center text-sm">
                <p className="truncate font-semibold text-white">{selectedMatch.team_a?.nom ?? "A determiner"}</p>
                <p className="text-muted-foreground">Score</p>
                <p className="truncate font-semibold text-white">{selectedMatch.team_b?.nom ?? "A determiner"}</p>
                <p className="text-2xl font-semibold text-white">{scoreA}</p>
                <p className="text-muted-foreground">-</p>
                <p className="text-2xl font-semibold text-white">{scoreB}</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(["a", "b"] as const).map((side) => {
                const teamName = side === "a" ? selectedMatch.team_a?.nom : selectedMatch.team_b?.nom;
                const penaltyScore = side === "a" ? penaltyScoreA : penaltyScoreB;

                return (
                  <div key={side} className="min-w-0 rounded-lg border border-white/10 bg-[#181818] p-3">
                    <p className="truncate text-center text-sm font-semibold text-white">{teamName ?? "A determiner"}</p>
                    <div className="mt-4 grid grid-cols-[44px_1fr_44px] items-center gap-2">
                      <Button type="button" variant="outline" size="icon-lg" onClick={() => updatePenaltyScore(side, -1)}>
                        -
                      </Button>
                      <div className="rounded-lg border border-amber-300/20 bg-amber-300/10 py-3 text-center text-4xl font-semibold text-amber-50">
                        {penaltyScore}
                      </div>
                      <Button type="button" variant="outline" size="icon-lg" onClick={() => updatePenaltyScore(side, 1)}>
                        +
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Button type="button" variant="outline" disabled={isPending} onClick={() => setShowPenaltyModal(false)}>
                Retour au score
              </Button>
              <Button type="button" disabled={isPending} onClick={handleFinishWithPenalties}>
                {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Valider le vainqueur
              </Button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
