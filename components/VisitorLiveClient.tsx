"use client";

import { useEffect, useState, useTransition } from "react";
import { Clock, Loader2, Radio, UserRound } from "lucide-react";

import { getVisitorLiveMatchAction, type VisitorLiveMatch } from "@/app/actions/visitor/live";
import type { Player } from "@/lib/types/player";

const positions = [
  { left: "50%", top: "12%" },
  { left: "25%", top: "38%" },
  { left: "75%", top: "38%" },
  { left: "34%", top: "68%" },
  { left: "66%", top: "68%" },
];

function MiniPitch({ players, accent }: { players: Player[]; accent: "emerald" | "amber" }) {
  const visiblePlayers = players.slice(0, 5);
  const extraCount = Math.max(0, players.length - visiblePlayers.length);
  const accentClass = accent === "emerald" ? "border-emerald-300/50 bg-emerald-300/20" : "border-amber-300/50 bg-amber-300/20";

  return (
    <div className="relative h-[280px] overflow-hidden rounded-lg border border-white/10 bg-[#14532d] sm:h-[320px]">
      <div className="absolute inset-3 rounded-lg border border-white/35" />
      <div className="absolute left-1/2 top-1/2 size-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30" />
      <div className="absolute left-0 top-1/2 h-px w-full bg-white/25" />
      <div className="absolute left-1/2 top-3 h-12 w-24 -translate-x-1/2 rounded-b-lg border border-t-0 border-white/30" />
      <div className="absolute bottom-3 left-1/2 h-12 w-24 -translate-x-1/2 rounded-t-lg border border-b-0 border-white/30" />

      {visiblePlayers.map((player, index) => (
        <div
          key={player.id}
          className="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-center"
          style={positions[index]}
        >
          <div className={`flex size-12 items-center justify-center overflow-hidden rounded-full border-2 text-white shadow-lg ${accentClass}`}>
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
          Joueurs non disponibles
        </div>
      ) : null}

      {extraCount > 0 ? (
        <span className="absolute bottom-3 right-3 rounded-full border border-white/20 bg-black/45 px-2 py-1 text-xs font-semibold text-white">
          +{extraCount}
        </span>
      ) : null}
    </div>
  );
}

function scoreLabel(score: number | null) {
  return score ?? 0;
}

export function VisitorLiveClient() {
  const [match, setMatch] = useState<VisitorLiveMatch>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadLiveMatch = () => {
    startTransition(async () => {
      const result = await getVisitorLiveMatchAction();

      if (result.success) {
        setMatch(result.data ?? null);
        setError(null);
      } else {
        setError(result.error || "Impossible de charger le live");
      }
    });
  };

  useEffect(() => {
    loadLiveMatch();
    const interval = window.setInterval(loadLiveMatch, 5000);

    return () => window.clearInterval(interval);
  }, []);

  if (error) {
    return (
      <section className="rounded-lg border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-100">
        {error}
      </section>
    );
  }

  if (!match) {
    return (
      <section className="rounded-lg border border-white/10 bg-[#101010] p-6 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-lg bg-white/10 text-white">
          {isPending ? <Loader2 className="size-5 animate-spin" /> : <Radio className="size-5" />}
        </div>
        <p className="mt-4 font-semibold text-white">Aucun match lance</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cette page affichera automatiquement le match quand l'admin le lancera.
        </p>
      </section>
    );
  }

  return (
    <div className="grid gap-4">
      <section className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-100">
              <Radio className="size-5 animate-pulse" />
              <p className="font-semibold">Match en cours</p>
            </div>
            <p className="mt-1 text-sm text-emerald-50/75">
              {match.pool?.nom ?? "Phase finale"} - {match.phase}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white">
            <Clock className="size-4 text-muted-foreground" />
            Actualisation auto
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-[#101010] p-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
          <p className="truncate text-lg font-semibold text-white">{match.team_a?.nom ?? "A determiner"}</p>
          <div className="rounded-lg border border-white/10 bg-black/30 px-4 py-3">
            <p className="text-3xl font-semibold text-white">
              {scoreLabel(match.score_a)} - {scoreLabel(match.score_b)}
            </p>
          </div>
          <p className="truncate text-lg font-semibold text-white">{match.team_b?.nom ?? "A determiner"}</p>
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <article className="rounded-lg border border-white/10 bg-[#101010] p-3">
          <h2 className="mb-3 text-center text-base font-semibold text-white">{match.team_a?.nom ?? "Equipe A"}</h2>
          <MiniPitch players={match.players_a} accent="emerald" />
        </article>
        <article className="rounded-lg border border-white/10 bg-[#101010] p-3">
          <h2 className="mb-3 text-center text-base font-semibold text-white">{match.team_b?.nom ?? "Equipe B"}</h2>
          <MiniPitch players={match.players_b} accent="amber" />
        </article>
      </section>
    </div>
  );
}
