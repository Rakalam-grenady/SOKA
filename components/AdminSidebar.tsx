"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, GitBranch, ListOrdered, Medal, Settings, Shield, Table2, Trophy, UsersRound, X, type LucideIcon } from "lucide-react";

import { getTournamentNavigationStateAction } from "@/app/actions/tournament/navigation";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";
import type { TournamentState } from "@/lib/types/tournament";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  activePrefix?: string;
};

const navItems: NavItem[] = [
  {
    label: "Equipes",
    href: ROUTES.ADMIN.TEAMS,
    icon: UsersRound,
  },
  {
    label: "Tournoi",
    href: ROUTES.ADMIN.TOURNAMENT_FORMAT,
    icon: Trophy,
    activePrefix: "/admin/tournoi",
  },
  {
    label: "Parametres",
    href: ROUTES.ADMIN.CONFIG,
    icon: Settings,
  },
];

function getTournamentSubItems(state: TournamentState | null): NavItem[] {
  const items: NavItem[] = [
    {
      label: "Format",
      href: ROUTES.ADMIN.TOURNAMENT_FORMAT,
      icon: Trophy,
    },
  ];

  if (state?.format_validated) {
    items.push({
      label: "Poules",
      href: ROUTES.ADMIN.TOURNAMENT_POOLS,
      icon: ListOrdered,
    });
  }

  if (state?.pools_validated) {
    items.push({
      label: "Matchs",
      href: ROUTES.ADMIN.TOURNAMENT_MATCHES,
      icon: CalendarDays,
    });
  }

  if (state?.group_matches_generated) {
    items.push({
      label: "Classements",
      href: ROUTES.ADMIN.TOURNAMENT_STANDINGS,
      icon: Table2,
    });
  }

  if (state?.group_stage_finished) {
    items.push({
      label: "Qualifies",
      href: ROUTES.ADMIN.TOURNAMENT_QUALIFIERS,
      icon: Medal,
    });
    items.push({
      label: "Arbre",
      href: ROUTES.ADMIN.TOURNAMENT_BRACKET,
      icon: GitBranch,
    });
  }

  return items;
}

export function AdminSidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const [tournamentState, setTournamentState] = useState<TournamentState | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const loadTournamentState = async () => {
      const result = await getTournamentNavigationStateAction();

      if (result.success) {
        setTournamentState(result.data ?? null);
      }
    };

    loadTournamentState();
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div className="flex h-full flex-col px-4 py-3">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href={ROUTES.ADMIN.TEAMS}
            onClick={onClose}
            className="flex h-11 items-center rounded-lg border border-white/10 bg-[#121212] px-3 text-white"
            aria-label="SOKA Admin"
          >
            <Shield className="size-5 text-white" />
            <span className="ml-2 text-sm font-semibold">SOKA Admin</span>
          </Link>
          <Button type="button" variant="outline" size="icon-lg" aria-label="Fermer le menu" onClick={onClose}>
            <X className="size-5" />
          </Button>
        </div>

        <nav className="grid gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const activePrefix = item.activePrefix ?? item.href;
            const isActive = pathname === item.href || pathname.startsWith(`${activePrefix}/`);
            const tournamentSubItems =
              item.href === ROUTES.ADMIN.TOURNAMENT_FORMAT ? getTournamentSubItems(tournamentState) : [];

            return (
              <div key={item.href} className="grid gap-1">
                <Link
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex h-12 items-center rounded-lg border px-3 text-sm font-medium transition-colors",
                    isActive
                      ? "border-white/20 bg-[#242424] text-white"
                      : "border-white/10 bg-[#101010] text-muted-foreground hover:bg-[#1a1a1a] hover:text-white"
                  )}
                >
                  <Icon className="size-4" />
                  <span className="ml-3">{item.label}</span>
                </Link>

                {tournamentSubItems.length > 0 ? (
                  <div className="ml-4 grid gap-1 border-l border-white/10 pl-3">
                    {tournamentSubItems.map((subItem) => {
                      const SubIcon = subItem.icon;
                      const isSubActive = pathname === subItem.href;

                      return (
                        <Link
                          key={subItem.href}
                          href={subItem.href}
                          onClick={onClose}
                          className={cn(
                            "flex h-10 items-center rounded-lg border px-3 text-sm font-medium transition-colors",
                            isSubActive
                              ? "border-white/20 bg-[#242424] text-white"
                              : "border-white/10 bg-[#0d0d0d] text-muted-foreground hover:bg-[#1a1a1a] hover:text-white"
                          )}
                        >
                          <SubIcon className="size-4" />
                          <span className="ml-3">{subItem.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
