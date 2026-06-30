import Link from "next/link";
import { Home, LogOut, Medal, Radio, Table2, Trophy, UsersRound } from "lucide-react";

import { ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: ROUTES.VISITOR.ROOT, label: "Accueil", icon: Home },
  { href: ROUTES.VISITOR.LIVE, label: "Live", icon: Radio },
  { href: ROUTES.VISITOR.TEAMS, label: "Equipes", icon: UsersRound },
  { href: ROUTES.VISITOR.POOLS, label: "Poules", icon: Table2 },
  { href: ROUTES.VISITOR.STANDINGS, label: "Classements", icon: Medal },
  { href: ROUTES.VISITOR.QUALIFIERS, label: "Qualifies", icon: Trophy },
  { href: ROUTES.VISITOR.BRACKET, label: "Arbre", icon: Trophy },
];

export default function VisitorLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  return (
    <div className="min-h-screen bg-[#080808] text-foreground">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080808]/90 px-3 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Link href={ROUTES.HOME} className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">Soka Antady</p>
                <p className="text-xs text-muted-foreground">Espace visiteur</p>
              </Link>
            </div>
            <a href={ROUTES.HOME}>
              <Button variant="outline" size="sm" aria-label="Deconnexion">
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Deconnexion</span>
              </Button>
            </a>

          </div>
          <nav className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-[#101010] px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-white/25 hover:text-white"
                >
                  <Icon className="size-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-3 py-4 md:px-5">{children}</main>
    </div>
  );
}
