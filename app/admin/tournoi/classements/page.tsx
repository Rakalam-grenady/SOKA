"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleAlert, Medal, Table2 } from "lucide-react";
import { toast } from "sonner";

import { getStandingsOverviewAction } from "@/app/actions/tournament/standings";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type { StandingsOverview } from "@/lib/services/tournament-standings.service";

export default function TournamentStandingsPage() {
  const [overview, setOverview] = useState<StandingsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOverview = async () => {
      const result = await getStandingsOverviewAction();

      if (result.success && result.data) {
        setOverview(result.data);
      } else {
        toast.error(result.error || "Erreur lors du chargement des classements");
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
            <h1>Classements</h1>
           
          </div>
          <Link href={ROUTES.ADMIN.TOURNAMENT_MATCHES}>
            <Button type="button" variant="outline">
              Matchs
            </Button>
          </Link>
          {overview?.state?.group_stage_finished ? (
            <Link href={ROUTES.ADMIN.TOURNAMENT_QUALIFIERS}>
              <Button type="button">
                Qualifies
              </Button>
            </Link>
          ) : null}
        </div>
      </section>

      {!overview?.state?.group_matches_generated ? (
        <section className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-5">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-5 text-amber-200" />
            <div>
              <p className="font-semibold text-amber-100">Matchs requis</p>
              <p className="mt-1 text-sm text-amber-50/75">
                Genere les matchs de poule pour voir les classements.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="grid gap-4">
        {(overview?.pools ?? []).map((pool) => (
          <article key={pool.id} className="rounded-lg border border-border bg-gray-900 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-white">
                <Table2 className="size-5 text-[#9ca3af]" />
                <h2 className="text-lg font-semibold">{pool.nom}</h2>
              </div>
              <span className="rounded-full border border-white/10 bg-[#101010] px-2 py-1 text-xs text-muted-foreground">
                {pool.standings.length} equipes
              </span>
            </div>

            <div className="mt-4 grid gap-2 md:hidden">
              {pool.standings.map((standing) => (
                <div key={standing.team.id} className="rounded-lg border border-white/10 bg-[#101010] p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                          standing.rank <= 2
                            ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
                            : "border-white/10 bg-[#181818] text-muted-foreground"
                        }`}
                      >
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
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex size-7 items-center justify-center rounded-full border text-xs font-semibold ${
                            standing.rank <= 2
                              ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
                              : "border-white/10 bg-[#101010] text-muted-foreground"
                          }`}
                        >
                          {standing.rank}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-semibold text-white">
                        <span className="inline-flex items-center gap-2">
                          {standing.rank === 1 ? <Medal className="size-4 text-amber-200" /> : null}
                          {standing.team.nom}
                        </span>
                      </td>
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
        ))}
      </section>
    </div>
  );
}
