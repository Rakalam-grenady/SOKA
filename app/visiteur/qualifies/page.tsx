import { Scale, ShieldCheck, Trophy } from "lucide-react";

import { getQualifiersOverview, type QualifiedTeam } from "@/lib/services/tournament-qualifiers.service";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage } from "@/lib/utils/errors";

function sourceLabel(source: QualifiedTeam["source"]) {
  if (source === "direct") return "Direct";
  if (source === "best_second") return "Meilleur 2e";
  return "Meilleur 3e";
}

function CandidateCard({ candidate }: { candidate: QualifiedTeam }) {
  const stats = candidate.comparisonStanding;

  return (
    <article
      className={`rounded-lg border p-3 ${
        candidate.selected
          ? "border-emerald-400/20 bg-emerald-400/10"
          : "border-white/10 bg-[#101010]"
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

      {candidate.ignoredOpponentNames.length > 0 ? (
        <p className="mt-3 text-xs text-amber-100/80">
          Normalisation : resultat(s) ignore(s) contre {candidate.ignoredOpponentNames.join(", ")}.
        </p>
      ) : null}
    </article>
  );
}

export default async function VisitorQualifiersPage() {
  const supabase = await createClient();

  try {
    const overview = await getQualifiersOverview(supabase);

    return (
      <div className="grid gap-4">
        <section>
          <div className="flex items-center gap-2 text-white">
            <Trophy className="size-6" />
            <h1>Qualifies</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Equipes qualifiees pour la phase finale.</p>
        </section>

        {!overview.state?.group_stage_finished ? (
          <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100">
            La liste definitive sera disponible quand tous les matchs de poule seront termines.
          </section>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Total qualifies</p>
            <p className="mt-1 text-2xl font-semibold text-white">
              {overview.qualifiedTeams.length}/{overview.selectedFormat?.qualified_total ?? 0}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Directs par poule</p>
            <p className="mt-1 text-2xl font-semibold text-white">
              {overview.selectedFormat?.qualified_per_pool ?? 0}
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#101010] p-3">
            <p className="text-xs text-muted-foreground">Arbre</p>
            <p className="mt-1 text-sm font-semibold text-white">
              {overview.selectedFormat?.knockout_label ?? "Non defini"}
            </p>
          </div>
        </section>

        <section className="rounded-lg border border-white/10 bg-[#101010] p-4">
          <div className="flex items-center gap-2 text-white">
            <ShieldCheck className="size-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Qualifies directs</h2>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {overview.directQualifiedTeams.map((candidate) => (
              <CandidateCard key={`${candidate.source}-${candidate.team.id}`} candidate={candidate} />
            ))}
          </div>
        </section>

        {overview.bestSecondCandidates.length > 0 ? (
          <section className="rounded-lg border border-white/10 bg-[#101010] p-4">
            <div className="flex items-center gap-2 text-white">
              <Scale className="size-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">Meilleurs 2e</h2>
            </div>
            <div className="mt-4 grid gap-2 md:grid-cols-2">
              {overview.bestSecondCandidates.map((candidate) => (
                <CandidateCard key={`${candidate.source}-${candidate.team.id}`} candidate={candidate} />
              ))}
            </div>
          </section>
        ) : null}

        {overview.bestThirdCandidates.length > 0 ? (
          <section className="rounded-lg border border-white/10 bg-[#101010] p-4">
            <div className="flex items-center gap-2 text-white">
              <Scale className="size-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">Meilleurs 3e</h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Les resultats contre les derniers sont ignores dans les poules plus grandes.
            </p>
            <div className="mt-4 grid gap-2 md:grid-cols-2">
              {overview.bestThirdCandidates.map((candidate) => (
                <CandidateCard key={`${candidate.source}-${candidate.team.id}`} candidate={candidate} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  } catch (error) {
    return (
      <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100">
        Qualifies non disponibles : {getErrorMessage(error)}
      </section>
    );
  }
}
