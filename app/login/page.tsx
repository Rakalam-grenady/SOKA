"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { loginAction } from "@/app/actions/auth/login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROUTES } from "@/lib/constants";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const result = await loginAction({ email, password });

    if (!result.success) {
      toast.error(result.error || "Email ou mot de passe incorrect");
      setLoading(false);
      return;
    }

    toast.success("Connexion reussie");
    router.push(ROUTES.ADMIN.TEAMS);
  };

  return (
    <main className="fond-login flex flex-col min-h-screen items-center justify-center px-4 text-white">
      <div className="w-full max-w-sm rounded-lg border border-white/10 bg-[#0d0d1a]/55 p-5 shadow-sm backdrop-blur">
        <div className="mb-8 text-center">
          <img src="/Image/logo-soka.png" alt="Logo du tournoi" className="mx-auto size-40" />
          <p className="-mt-5 text-2xl font-extrabold text-white">ANTADY SOKERA</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="admin@tournoi.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="password">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-2"
            />
          </div>

          <Button variant="boord" type="submit" className="w-full" disabled={loading}>
            {loading ? "Connexion..." : "Se connecter"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-white/60">
          Acces reserve aux administrateurs
        </p>
      </div>


      <Button variant="boord" type="submit" className="w-full mt-4" disabled={loading}>
        <a href={ROUTES.HOME}>Retour à l'accueil</a>
      </Button>


    </main>
  );
}
