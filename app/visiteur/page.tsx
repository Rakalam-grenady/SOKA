import Link from "next/link";
import { GitBranch, Medal, Table2, Trophy, UsersRound } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { ROUTES } from "@/lib/constants";

const cards = [
  {
    href: ROUTES.VISITOR.TEAMS,
    title: "Equipes",
    description: "Liste des equipes et joueurs inscrits.",
    icon: UsersRound,
  },
  {
    href: ROUTES.VISITOR.POOLS,
    title: "Poules",
    description: "Composition des poules du tournoi.",
    icon: Table2,
  },
  {
    href: ROUTES.VISITOR.STANDINGS,
    title: "Classements",
    description: "Classement actualise apres les matchs de poule.",
    icon: Medal,
  },
  {
    href: ROUTES.VISITOR.QUALIFIERS,
    title: "Qualifies",
    description: "Equipes qualifiees pour la phase finale.",
    icon: Trophy,
  },
  {
    href: ROUTES.VISITOR.BRACKET,
    title: "Arbre final",
    description: "Phase a elimination directe et resultats.",
    icon: GitBranch,
  },
];

export default async function VisitorDashboardPage() {
  const supabase = await createClient();
  const [{ count: teamCount }, { count: matchCount }, { data: state }] = await Promise.all([
    supabase.from("teams").select("id", { count: "exact", head: true }),
    supabase.from("matches").select("id", { count: "exact", head: true }),
    supabase.from("tournament_state").select("*").eq("singleton_key", true).maybeSingle(),
  ]);

  return (
    <div className="grid gap-4">
      <section className="rounded-lg border border-white/10 bg-[#101010] p-5">
        <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Vue publique</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Tournoi en direct</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Consulte les equipes, les poules, les classements et l'arbre final sans compte admin.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-[#101010] p-4">
          <p className="text-xs text-muted-foreground">Equipes</p>
          <p className="mt-1 text-2xl font-semibold text-white">{teamCount ?? 0}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101010] p-4">
          <p className="text-xs text-muted-foreground">Matchs</p>
          <p className="mt-1 text-2xl font-semibold text-white">{matchCount ?? 0}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-[#101010] p-4">
          <p className="text-xs text-muted-foreground">Etat</p>
          <p className="mt-1 text-sm font-semibold text-white">{state?.status ?? "setup"}</p>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <Link key={card.href} href={card.href} className="block">
              <article className="h-full rounded-lg border border-white/10 bg-[#101010] p-4 transition-colors hover:border-white/25 hover:bg-[#151515]">
                <div className="flex size-10 items-center justify-center rounded-lg bg-white/10 text-white">
                  <Icon className="size-5" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-white">{card.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{card.description}</p>
              </article>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
