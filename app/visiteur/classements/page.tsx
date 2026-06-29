import { Medal, Table2 } from "lucide-react";

import { getStandingsOverview } from "@/lib/services/tournament-standings.service";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage } from "@/lib/utils/errors";

export default async function VisitorStandingsPage() {
  const supabase = await createClient();

  try {
    const overview = await getStandingsOverview(supabase);

    return (
      <div className="grid gap-4">
        <section>
          <div className="flex items-center gap-2 text-white">
            <Medal className="size-6" />
            <h1>Classements</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Classements des equipes par poule.</p>
        </section>

        {!overview.state?.group_matches_generated ? (
          <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100">
            Les classements seront disponibles apres generation des matchs de poule.
          </section>
        ) : null}

        <section className="grid gap-4">
          {overview.pools.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/15 bg-[#101010] p-6 text-center">
              <p className="font-semibold text-white">Aucun classement disponible</p>
            </div>
          ) : (
            overview.pools.map((pool) => (
              <article key={pool.id} className="rounded-lg border border-white/10 bg-[#101010] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-white">
                    <Table2 className="size-5 text-muted-foreground" />
                    <h2 className="text-lg font-semibold">{pool.nom}</h2>
                  </div>
                  <span className="rounded-full border border-white/10 px-2 py-1 text-xs text-muted-foreground">
                    {pool.standings.length} equipes
                  </span>
                </div>

                <div className="mt-4 grid gap-2 md:hidden">
                  {pool.standings.map((standing) => (
                    <div key={standing.team.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#101010] text-xs font-semibold text-white">
                            {standing.rank}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {standing.rank === 1 ? <Medal className="mr-1 inline size-4 text-amber-200" /> : null}
                              {standing.team.nom}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {standing.played} MJ - {standing.won}V {standing.drawn}N {standing.lost}D
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-2xl font-semibold text-white">{standing.points}</p>
                          <p className="text-xs text-muted-foreground">pts</p>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="rounded-lg border border-white/10 bg-black/20 p-2">
                          <p className="text-muted-foreground">BP</p>
                          <p className="mt-1 font-semibold text-white">{standing.goalsFor}</p>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-black/20 p-2">
                          <p className="text-muted-foreground">BC</p>
                          <p className="mt-1 font-semibold text-white">{standing.goalsAgainst}</p>
                        </div>
                        <div className="rounded-lg border border-white/10 bg-black/20 p-2">
                          <p className="text-muted-foreground">Diff</p>
                          <p className="mt-1 font-semibold text-white">{standing.goalDifference}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 hidden overflow-hidden rounded-lg border border-white/10 md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-muted-foreground">
                      <tr className="border-b border-white/10">
                        <th className="w-12 py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Equipe</th>
                        <th className="py-2 pr-3 text-center">MJ</th>
                        <th className="py-2 pr-3 text-center">V</th>
                        <th className="py-2 pr-3 text-center">N</th>
                        <th className="py-2 pr-3 text-center">D</th>
                        <th className="py-2 pr-3 text-center">BP</th>
                        <th className="py-2 pr-3 text-center">BC</th>
                        <th className="py-2 pr-3 text-center">Diff</th>
                        <th className="py-2 text-center">Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pool.standings.map((standing) => (
                        <tr key={standing.team.id} className="border-b border-white/5 last:border-b-0">
                          <td className="py-3 pr-3 text-white">{standing.rank}</td>
                          <td className="py-3 pr-3 font-semibold text-white">{standing.team.nom}</td>
                          <td className="py-3 pr-3 text-center text-muted-foreground">{standing.played}</td>
                          <td className="py-3 pr-3 text-center text-muted-foreground">{standing.won}</td>
                          <td className="py-3 pr-3 text-center text-muted-foreground">{standing.drawn}</td>
                          <td className="py-3 pr-3 text-center text-muted-foreground">{standing.lost}</td>
                          <td className="py-3 pr-3 text-center text-muted-foreground">{standing.goalsFor}</td>
                          <td className="py-3 pr-3 text-center text-muted-foreground">{standing.goalsAgainst}</td>
                          <td className="py-3 pr-3 text-center text-muted-foreground">{standing.goalDifference}</td>
                          <td className="py-3 text-center font-semibold text-white">{standing.points}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    );
  } catch (error) {
    return (
      <section className="rounded-lg border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
        Impossible de charger les classements : {getErrorMessage(error)}
      </section>
    );
  }
}
