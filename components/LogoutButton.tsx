"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Deconnexion reussie");
    router.push("/login");
  };

  return (
    <Button variant="outline" size="sm" onClick={handleLogout} aria-label="Deconnexion">
      <LogOut className="size-4" />
      <span className="hidden sm:inline">Deconnexion</span>
    </Button>
  );
}
