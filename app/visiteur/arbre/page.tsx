import { ArrowRight, GitBranch, Trophy } from "lucide-react";

import { getBracketOverview } from "@/lib/services/tournament-bracket.service";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage } from "@/lib/utils/errors";

function scoreLabel(score: number | null, penaltyScore?: number | null) {
  if (score === null) return "-";
  return penaltyScore !== null && penaltyScore !== undefined ? `${score} (${penaltyScore})` : String(score);
}

export default async function VisitorBracketPage() {
  const supabase = await createClient();

  try {
    const overview = await getBracketOverview(supabase);
    const matches = overview.rounds.flatMap((round) => round.matches);

    return (
      <div className="grid gap-4">
        <section>
          <div className="flex items-center gap-2 text-white">
            <GitBranch className="size-6" />
            <h1>Arbre final</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Phase finale du tournoi en lecture seule.</p>
        </section>

        {matches.length === 0 ? (
          <section className="rounded-lg border border-dashed border-white/15 bg-[#101010] p-6 text-center">
            <p className="font-semibold text-white">Arbre non disponible</p>
            <p className="mt-1 text-sm text-muted-foreground">L'arbre apparaitra apres generation par l'admin.</p>
          </section>
        ) : (
          <section className="overflow-x-auto pb-2">
            <div className="flex min-w-[920px] items-stretch gap-0">
              {overview.rounds.map((round, roundIndex) => (
                <div key={round.phase} className="flex items-stretch">
                  <article className="w-[280px] rounded-lg border border-white/10 bg-[#101010] p-3">
                    <div className="flex items-center gap-2 text-white">
                      <Trophy className="size-5 text-muted-foreground" />
                      <h2 className="text-lg font-semibold">{round.label}</h2>
                    </div>
                    <div
                      className="mt-4 grid gap-3"
                      style={{
                        paddingTop: `${roundIndex * 22}px`,
                        paddingBottom: `${roundIndex * 22}px`,
                      }}
                    >
                      {round.matches.map((match) => (
                        <div key={match.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-2">
                              <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-xs text-muted-foreground">
                                {match.slot}
                              </span>
                              <span className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-xs text-muted-foreground">
                                {match.leg === 2 ? "Retour" : "Aller"}
                              </span>
                            </div>
                            <span className="rounded-full border border-white/10 bg-[#101010] px-2 py-1 text-xs text-muted-foreground">
                              {match.statut === "termine" ? "Termine" : match.statut === "en_cours" ? "En cours" : "A venir"}
                            </span>
                          </div>

                          <div className="mt-3 grid gap-2 text-sm">
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#101010] px-3 py-2">
                              <span className="truncate text-white">{match.team_a?.nom ?? "A determiner"}</span>
                              <span className="font-semibold text-white">
                                {scoreLabel(match.score_a, match.penalty_score_a)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#101010] px-3 py-2">
                              <span className="truncate text-white">{match.team_b?.nom ?? "A determiner"}</span>
                              <span className="font-semibold text-white">
                                {scoreLabel(match.score_b, match.penalty_score_b)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>

                  {roundIndex < overview.rounds.length - 1 ? (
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
      </div>
    );
  } catch (error) {
    return (
      <section className="rounded-lg border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
        Impossible de charger l'arbre : {getErrorMessage(error)}
      </section>
    );
  }
}
