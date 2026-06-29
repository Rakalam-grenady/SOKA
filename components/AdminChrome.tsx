"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";

import { AdminSidebar } from "@/components/AdminSidebar";
import { LogoutButton } from "@/components/LogoutButton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

export function AdminChrome({
  children,
  email,
  initials,
}: {
  children: ReactNode;
  email: string;
  initials: string;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen text-foreground" style={{
      background: `
        radial-gradient(ellipse at 90% 5%, rgba(180,180,180,0.07) 0%, transparent 45%),
        linear-gradient(160deg, #0a0a0a 0%, #111111 40%, #1a1a1a 100%)
      `
    }}>
      <AdminSidebar open={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      <header className="sticky top-0 z-30 border-b border-white/10 px-3 py-2 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            aria-label="Ouvrir le menu"
            onClick={() => setIsMenuOpen(true)}
          >
            <Menu className="size-5" />
          </Button>

          <div className="flex min-w-0 items-center gap-2">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-xs font-medium text-foreground">{email}</p>
              <p className="text-[11px] text-muted-foreground">Connecte</p>
            </div>
            <Avatar className="border border-white/10 bg-[#121212]">
              <AvatarFallback className="bg-[#121212] text-xs font-semibold text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="px-3 py-4 md:px-5">{children}</main>
    </div>
  );
}
