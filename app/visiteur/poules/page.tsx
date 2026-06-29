import { Table2, UsersRound } from "lucide-react";

import { getPoolsOverview } from "@/lib/services/tournament-pools.service";
import { createClient } from "@/lib/supabase/server";
import { getErrorMessage } from "@/lib/utils/errors";

export default async function VisitorPoolsPage() {
  const supabase = await createClient();

  try {
    const overview = await getPoolsOverview(supabase);

    return (
      <div className="grid gap-4">
        <section>
          <div className="flex items-center gap-2 text-white">
            <Table2 className="size-6" />
            <h1>Poules</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Composition publique des poules.</p>
        </section>

        {overview.pools.length === 0 ? (
          <section className="rounded-lg border border-dashed border-white/15 bg-[#101010] p-6 text-center">
            <p className="font-semibold text-white">Poules non disponibles</p>
            <p className="mt-1 text-sm text-muted-foreground">Les poules apparaitront apres tirage.</p>
          </section>
        ) : (
          <section className="grid gap-3 md:grid-cols-2">
            {overview.pools.map((pool) => (
              <article key={pool.id} className="rounded-lg border border-white/10 bg-[#101010] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-white">{pool.nom}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {pool.teams.length}/{pool.expected_teams_count} equipes
                    </p>
                  </div>
                  <div className="flex size-9 items-center justify-center rounded-lg bg-white/10 text-white">
                    <UsersRound className="size-4" />
                  </div>
                </div>

                <div className="mt-4 grid gap-2">
                  {pool.teams.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-white/10 p-3 text-sm text-muted-foreground">
                      Aucune equipe dans cette poule.
                    </p>
                  ) : (
                    pool.teams.map((poolTeam) => (
                      <div key={poolTeam.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                        <p className="font-semibold text-white">{poolTeam.team.nom}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Position {poolTeam.position}</p>
                      </div>
                    ))
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    );
  } catch (error) {
    return (
      <section className="rounded-lg border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
        Impossible de charger les poules : {getErrorMessage(error)}
      </section>
    );
  }
}
