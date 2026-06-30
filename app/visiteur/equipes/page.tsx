import { UserRound, UsersRound } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import type { Player } from "@/lib/types/player";
import type { Team } from "@/lib/types/team";

type PublicTeam = Pick<Team, "id" | "nom" | "created_at"> & {
  players: Player[];
};

const pitchPositions = [
  { left: "50%", top: "25%" },
  { left: "27%", top: "50%" },
  { left: "73%", top: "50%" },
  { left: "36%", top: "80%" },
  { left: "64%", top: "80%" },
];

function TeamPitch({ players }: { players: Player[] }) {
  const visiblePlayers = players.slice(0, 5);
  const extraPlayers = players.slice(5);

  return (
    <div className="grid gap-3">
      <div className="relative h-[300px] overflow-hidden rounded-lg border border-white/10 bg-[#14532d] sm:h-[340px]">
        <div className="absolute inset-3 rounded-lg border border-white/35" />
        <div className="absolute left-1/2 top-1/2 size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30" />
        <div className="absolute left-0 top-1/2 h-px w-full bg-white/25" />
        <div className="absolute left-1/2 top-3 h-12 w-24 -translate-x-1/2 rounded-b-lg border border-t-0 border-white/30" />
        <div className="absolute bottom-3 left-1/2 h-12 w-24 -translate-x-1/2 rounded-t-lg border border-b-0 border-white/30" />

        {visiblePlayers.map((player, index) => (
          <div
            key={player.id}
            className="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center"
            style={pitchPositions[index]}
          >
            <div className={`flex size-12 items-center justify-center overflow-hidden rounded-full  ${player.role === 'joueur' ? ' border-1 border-white' : 'border-2 border-yellow-400'} bg-white/15 text-white shadow-lg`}>
              {player.photo_url ? (
                <img src={player.photo_url} alt={`${player.prenom} ${player.nom}`} className="size-full object-cover" />
              ) : (
                <UserRound className="size-5" />
              )}
            </div>
            <p className="line-clamp-2 max-w-20 rounded-md bg-black/45 px-1.5 py-1 text-[10px] font-semibold leading-tight text-white">
              {player.prenom} {player.nom}
            </p>
          </div>
        ))}

        {visiblePlayers.length === 0 ? (
          <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-white/70">
            Aucun joueur affiche.
          </div>
        ) : null}
      </div>

      {extraPlayers.length > 0 ? (
        <div className="grid gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Autres joueurs</p>
          <div className="flex flex-wrap gap-2">
            {extraPlayers.map((player) => (
              <span key={player.id} className="rounded-full border border-white/10 bg-black/20 px-2 py-1 text-xs text-white">
                {player.prenom} {player.nom}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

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

              <div className="mt-4">
                <TeamPitch players={team.players} />
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
