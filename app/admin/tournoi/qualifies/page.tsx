"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleAlert, Scale, ShieldCheck, Trophy } from "lucide-react";
import { toast } from "sonner";

import { getQualifiersOverviewAction } from "@/app/actions/tournament/qualifiers";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type {
  QualifiedTeam,
  QualifiersOverview,
} from "@/lib/services/tournament-qualifiers.service";

function sourceLabel(source: QualifiedTeam["source"]) {
  if (source === "direct") return "Qualification directe";
  if (source === "best_second") return "Meilleur 2e";
  return "Meilleur 3e";
}

function StatsLine({ candidate }: { candidate: QualifiedTeam }) {
  const stats = candidate.comparisonStanding;

  return (
    <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
      <div className="rounded-lg border border-white/10 bg-black/20 p-2">
        <p className="text-muted-foreground">Pts</p>
        <p className="mt-1 font-semibold text-white">{stats.points}</p>
      </div>
      <div className="rounded-lg border border-white/10 bg-black/20 p-2">
        <p className="text-muted-foreground">Diff</p>
        <p className="mt-1 font-semibold text-white">{stats.goalDifference}</p>
      </div>
      <div className="rounded-lg border border-white/10 bg-black/20 p-2">
        <p className="text-muted-foreground">BP</p>
        <p className="mt-1 font-semibold text-white">{stats.goalsFor}</p>
      </div>
      <div className="rounded-lg border border-white/10 bg-black/20 p-2">
        <p className="text-muted-foreground">BC</p>
        <p className="mt-1 font-semibold text-white">{stats.goalsAgainst}</p>
      </div>
    </div>
  );
}

function CandidateCard({ candidate }: { candidate: QualifiedTeam }) {
  return (
    <article
      className={`rounded-lg border p-3 ${
        candidate.selected
          ? "border-emerald-400/20 bg-emerald-400/10"
          : "border-white/10 bg-[#330202ea]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-white">{candidate.team.nom}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {candidate.pool.nom} - {candidate.poolRank}e - {sourceLabel(candidate.source)}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-1 text-xs ${
            candidate.selected
              ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
              : "border-white/10 bg-black/20 text-muted-foreground"
          }`}
        >
          {candidate.selected ? "Qualifie" : "Non retenu"}
        </span>
      </div>

      <StatsLine candidate={candidate} />

      {candidate.ignoredOpponentNames.length > 0 ? (
        <p className="mt-3 text-xs text-amber-100/80">
          Normalisation : resultat(s) ignore(s) contre {candidate.ignoredOpponentNames.join(", ")}.
        </p>
      ) : null}
    </article>
  );
}

export default function TournamentQualifiersPage() {
  const [overview, setOverview] = useState<QualifiersOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOverview = async () => {
      const result = await getQualifiersOverviewAction();

      if (result.success && result.data) {
        setOverview(result.data);
      } else {
        toast.error(result.error || "Erreur lors du chargement des qualifies");
      }

      setLoading(false);
    };

    loadOverview();
  }, []);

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
            <h1>Qualifies</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Selection des equipes qualifiees pour la phase finale.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.ADMIN.TOURNAMENT_STANDINGS}>
              <Button type="button" variant="outline">
                Classements
              </Button>
            </Link>
            {overview?.state?.group_stage_finished ? (
              <Link href={ROUTES.ADMIN.TOURNAMENT_BRACKET}>
                <Button type="button">
                  Arbre
                </Button>
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      {!overview?.state?.group_stage_finished ? (
        <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-5">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 text-amber-200" />
            <div>
              <p className="font-semibold text-amber-100">Phase de poule non terminee</p>
              <p className="mt-1 text-sm text-amber-50/75">
                Tous les matchs de poule doivent etre termines avant de valider les qualifies.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {overview?.selectedFormat ? (
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Total qualifies</p>
            <p className="mt-1 text-2xl font-semibold text-white">
              {overview.qualifiedTeams.length}/{overview.selectedFormat.qualified_total}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Directs par poule</p>
            <p className="mt-1 text-2xl font-semibold text-white">
              {overview.selectedFormat.qualified_per_pool}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Arbre</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {overview.selectedFormat.knockout_label}
            </p>
          </div>
        </section>
      ) : null}

      <section className="rounded-lg border border-border bg-gray-900 p-4">
        <div className="flex items-center gap-2 text-white">
          <ShieldCheck className="size-5 text-[#9ca3af]" />
          <h2 className="text-lg font-semibold">Qualifies directs</h2>
        </div>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {(overview?.directQualifiedTeams ?? []).map((candidate) => (
            <CandidateCard key={`${candidate.source}-${candidate.team.id}`} candidate={candidate} />
          ))}
        </div>
      </section>

      {(overview?.bestSecondCandidates.length ?? 0) > 0 ? (
        <section className="rounded-lg border border-border bg-gray-900 p-4">
          <div className="flex items-center gap-2 text-white">
            <Scale className="size-5 text-[#9ca3af]" />
            <h2 className="text-lg font-semibold">Meilleurs 2e</h2>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {overview?.bestSecondCandidates.map((candidate) => (
              <CandidateCard key={`${candidate.source}-${candidate.team.id}`} candidate={candidate} />
            ))}
          </div>
        </section>
      ) : null}

      {(overview?.bestThirdCandidates.length ?? 0) > 0 ? (
        <section className="rounded-lg border border-border bg-gray-900 p-4">
          <div className="flex items-center gap-2 text-white">
            <Scale className="size-5 text-[#9ca3af]" />
            <h2 className="text-lg font-semibold">Meilleurs 3e</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Comparaison officielle : les resultats contre les derniers sont ignores dans les poules plus grandes.
          </p>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {overview?.bestThirdCandidates.map((candidate) => (
              <CandidateCard key={`${candidate.source}-${candidate.team.id}`} candidate={candidate} />
            ))}
          </div>
        </section>
      ) : null}

      {overview?.state?.group_stage_finished ? (
        <section className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-4">
          <div className="flex items-center gap-2 text-emerald-200">
            <Trophy className="size-5" />
            <p className="font-semibold">Pret pour la generation de l'arbre final</p>
          </div>
        </section>
      ) : null}
    </div>
  );
}
