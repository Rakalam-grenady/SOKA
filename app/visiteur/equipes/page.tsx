import { UserRound, UsersRound } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import type { Player } from "@/lib/types/player";
import type { Team } from "@/lib/types/team";

type PublicTeam = Pick<Team, "id" | "nom" | "created_at"> & {
  players: Player[];
};

export default async function VisitorTeamsPage() {
  const supabase = await createClient();
  const [teamsResult, playersResult] = await Promise.all([
    supabase
      .from("teams")
      .select("id, nom, created_at")
      .order("nom", { ascending: true }),
    supabase
      .from("players")
      .select("*")
      .order("created_at", { ascending: true }),
  ]);

  const players = (playersResult.data ?? []) as Player[];
  const teams = ((teamsResult.data ?? []) as Array<Pick<Team, "id" | "nom" | "created_at">>).map((team) => ({
    ...team,
    players: players.filter((player) => player.team_id === team.id),
  }));

  return (
    <div className="grid gap-4">
      <section>
        <div className="flex items-center gap-2 text-white">
          <UsersRound className="size-6" />
          <h1>Equipes</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Liste publique des equipes et de leurs joueurs.
        </p>
      </section>

      {teamsResult.error || playersResult.error ? (
        <section className="rounded-lg border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
          Impossible de charger les equipes : {teamsResult.error?.message ?? playersResult.error?.message}
        </section>
      ) : null}

      {teams.length === 0 ? (
        <section className="rounded-lg border border-dashed border-white/15 bg-[#101010] p-6 text-center">
          <p className="font-semibold text-white">Aucune equipe inscrite</p>
          <p className="mt-1 text-sm text-muted-foreground">Les equipes apparaitront ici apres inscription.</p>
        </section>
      ) : (
        <section className="grid gap-3 md:grid-cols-2">
          {teams.map((team) => (
            <article key={team.id} className="rounded-lg border border-white/10 bg-[#101010] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-white">{team.nom}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">{team.players.length} joueur(s)</p>
                </div>
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                  <UsersRound className="size-4" />
                </div>
              </div>

              <div className="mt-4 grid gap-2">
                {team.players.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-white/10 p-3 text-sm text-muted-foreground">
                    Aucun joueur affiche.
                  </p>
                ) : (
                  team.players.map((player) => (
                    <div key={player.id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/20 p-2">
                      {player.photo_url ? (
                        <img
                          src={player.photo_url}
                          alt={`${player.prenom} ${player.nom}`}
                          className="size-11 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex size-11 items-center justify-center rounded-lg bg-white/10 text-white">
                          <UserRound className="size-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {player.prenom} {player.nom}
                        </p>
                        <p className="text-xs text-muted-foreground">{player.role}</p>
                      </div>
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
}
