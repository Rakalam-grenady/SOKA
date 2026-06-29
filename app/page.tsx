import Link from "next/link";
import { Shield, UsersRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080808] px-4 py-8 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-4xl flex-col justify-center gap-6">
        <section>
          <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Tournoi Foot</p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">Soka Antady</h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Choisis ton espace pour administrer le tournoi ou consulter les informations publiques.
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <Link href={ROUTES.LOGIN} className="block">
            <article className="h-full rounded-lg border border-white/10 bg-[#101010] p-5 transition-colors hover:border-white/25 hover:bg-[#151515]">
              <div className="flex size-11 items-center justify-center rounded-lg bg-white/10">
                <Shield className="size-5" />
              </div>
              <h2 className="mt-4 text-xl font-semibold">Admin</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Gestion des equipes, paiements, poules, matchs et arbre final.
              </p>
              <Button type="button" className="mt-5 w-full">
                Connexion admin
              </Button>
            </article>
          </Link>

          <Link href={ROUTES.VISITOR.ROOT} className="block">
            <article className="h-full rounded-lg border border-white/10 bg-[#101010] p-5 transition-colors hover:border-white/25 hover:bg-[#151515]">
              <div className="flex size-11 items-center justify-center rounded-lg bg-white/10">
                <UsersRound className="size-5" />
              </div>
              <h2 className="mt-4 text-xl font-semibold">Visiteur</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Consultation des equipes, poules, classements, qualifies et resultats.
              </p>
              <Button type="button" variant="outline" className="mt-5 w-full">
                Voir le tournoi
              </Button>
            </article>
          </Link>
        </section>
      </div>
    </main>
  );
}
