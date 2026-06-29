"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Edit3, Eye, MoveLeft, Plus, PlusIcon, Save, Trash2, UserPlus, UsersRound, Wallet } from "lucide-react";
import { toast } from "sonner";

import { createPlayerAction } from "@/app/actions/players/create";
import { deletePlayerAction } from "@/app/actions/players/delete";
import { listPlayersAction } from "@/app/actions/players/list";
import { updatePlayerAction } from "@/app/actions/players/update";
import { uploadPlayerPhoto } from "@/app/actions/players/upload";
import { createPaymentAction } from "@/app/actions/payments/create";
import { listPaymentsAction } from "@/app/actions/payments/list";
import { getTeamDetailAction } from "@/app/actions/teams/detail";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROUTES } from "@/lib/constants";
import type { Paiement } from "@/lib/types/payment";
import type { Player, PlayerRole } from "@/lib/types/player";
import type { Team } from "@/lib/types/team";

interface TeamDetailClientProps {
  team: Team;
  initialPlayers: Player[];
  initialPayments: Paiement[];
  teamId: string;
}

const paymentStatusConfig = {
  paye: {
    label: "Paye",
    className: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
  },
  en_cours: {
    label: "En cours",
    className: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  },
  non_paye: {
    label: "Non paye",
    className: "border-rose-400/25 bg-rose-400/10 text-rose-300",
  },
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("fr-FR").format(new Date(date));
}

function roleLabel(role: PlayerRole) {
  return role === "capitaine" ? "Capitaine" : "Joueur";
}

export default function TeamDetailClient({
  team,
  initialPlayers,
  initialPayments,
  teamId,
}: TeamDetailClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [players, setPlayers] = useState<Player[]>(initialPlayers);
  const [payments, setPayments] = useState<Paiement[]>(initialPayments);
  const [teamState, setTeamState] = useState<Team>(team);
  const [isAddPlayerModalOpen, setIsAddPlayerModalOpen] = useState(false);
  const [isEditPlayerModalOpen, setIsEditPlayerModalOpen] = useState(false);
  const [addPlayerPrenom, setAddPlayerPrenom] = useState("");
  const [addPlayerNom, setAddPlayerNom] = useState("");
  const [addPlayerPhoto, setAddPlayerPhoto] = useState<File | null>(null);
  const [addPlayerPhotoPreview, setAddPlayerPhotoPreview] = useState<string | null>(null);
  const [addPlayerRole, setAddPlayerRole] = useState<PlayerRole>("joueur");
  const [editPlayer, setEditPlayer] = useState<Player | null>(null);
  const [editPlayerPrenom, setEditPlayerPrenom] = useState("");
  const [editPlayerNom, setEditPlayerNom] = useState("");
  const [editPlayerPhoto, setEditPlayerPhoto] = useState<File | null>(null);
  const [editPlayerPhotoPreview, setEditPlayerPhotoPreview] = useState<string | null>(null);
  const [editPlayerRole, setEditPlayerRole] = useState<PlayerRole>("joueur");
  const [paiementMontant, setPaiementMontant] = useState(0);
  const [paiementMode, setPaiementMode] = useState("espece");

  function resetAddPlayerForm() {
    setAddPlayerPrenom("");
    setAddPlayerNom("");
    setAddPlayerPhoto(null);
    if (addPlayerPhotoPreview) URL.revokeObjectURL(addPlayerPhotoPreview);
    setAddPlayerPhotoPreview(null);
    setAddPlayerRole("joueur");
  }

  function resetEditPlayerForm() {
    setEditPlayer(null);
    setEditPlayerPrenom("");
    setEditPlayerNom("");
    setEditPlayerPhoto(null);
    if (editPlayerPhotoPreview && editPlayerPhoto) URL.revokeObjectURL(editPlayerPhotoPreview);
    setEditPlayerPhotoPreview(null);
    setEditPlayerRole("joueur");
  }

  async function refreshPlayersAndTeam() {
    const [playersResult, teamResult] = await Promise.all([
      listPlayersAction(teamId),
      getTeamDetailAction(teamId),
    ]);

    if (playersResult.success && playersResult.data) setPlayers(playersResult.data);
    if (teamResult.success && teamResult.data) setTeamState(teamResult.data);
  }

  function handleAddPlayerPhotoChange(file: File | null) {
    if (addPlayerPhotoPreview) URL.revokeObjectURL(addPlayerPhotoPreview);
    setAddPlayerPhoto(file);
    setAddPlayerPhotoPreview(file ? URL.createObjectURL(file) : null);
  }

  function handleEditPlayerPhotoChange(file: File | null) {
    if (editPlayerPhotoPreview && editPlayerPhoto) URL.revokeObjectURL(editPlayerPhotoPreview);
    setEditPlayerPhoto(file);
    setEditPlayerPhotoPreview(file ? URL.createObjectURL(file) : editPlayer?.photo_url ?? null);
  }

  function openEditPlayerModal(player: Player) {
    setEditPlayer(player);
    setEditPlayerPrenom(player.prenom);
    setEditPlayerNom(player.nom);
    setEditPlayerRole(player.role);
    setEditPlayerPhoto(null);
    setEditPlayerPhotoPreview(player.photo_url);
    setIsEditPlayerModalOpen(true);
  }

  async function handleAddPlayer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    if (players.length >= 5) {
      toast.error("Maximum 5 joueurs par equipe");
      setLoading(false);
      return;
    }

    if (!addPlayerPhoto) {
      toast.error("Photo du joueur requise");
      setLoading(false);
      return;
    }

    try {
      const uploadResult = await uploadPlayerPhoto(addPlayerPhoto, teamId);
      const photoUrl = uploadResult.data?.url;

      if (!uploadResult.success || !photoUrl) {
        toast.error(uploadResult.error || "Erreur lors de l'upload de la photo");
        return;
      }

      const result = await createPlayerAction({
        team_id: teamId,
        prenom: addPlayerPrenom,
        nom: addPlayerNom,
        photo_url: photoUrl,
        role: addPlayerRole,
      });

      if (!result.success) {
        toast.error(result.error || "Erreur lors de l'ajout du joueur");
        return;
      }

      await refreshPlayersAndTeam();
      resetAddPlayerForm();
      setIsAddPlayerModalOpen(false);
      toast.success("Joueur ajoute avec succes");
    } catch (error) {
      console.error("Add player error:", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'ajout du joueur");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdatePlayer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editPlayer) return;

    setLoading(true);

    try {
      let photoUrl = editPlayer.photo_url;

      if (editPlayerPhoto) {
        const uploadResult = await uploadPlayerPhoto(editPlayerPhoto, teamId);
        if (!uploadResult.success || !uploadResult.data?.url) {
          toast.error(uploadResult.error || "Erreur lors de l'upload de la photo");
          return;
        }
        photoUrl = uploadResult.data.url;
      }

      const result = await updatePlayerAction(editPlayer.id, {
        prenom: editPlayerPrenom,
        nom: editPlayerNom,
        role: editPlayerRole,
        photo_url: photoUrl,
      });

      if (!result.success) {
        toast.error(result.error || "Erreur lors de la modification du joueur");
        return;
      }

      await refreshPlayersAndTeam();
      resetEditPlayerForm();
      setIsEditPlayerModalOpen(false);
      toast.success("Joueur modifie avec succes");
    } catch (error) {
      console.error("Update player error:", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la modification");
    } finally {
      setLoading(false);
    }
  }

  async function handleDeletePlayer(playerId: string, playerName: string) {
    const confirmed = window.confirm(`Supprimer ${playerName} ? Cette action est definitive.`);
    if (!confirmed) return;

    setLoading(true);

    try {
      const deleteResult = await deletePlayerAction(playerId);
      if (!deleteResult.success) {
        toast.error(deleteResult.error || "Impossible de supprimer le joueur");
        return;
      }

      await refreshPlayersAndTeam();
      toast.success("Joueur supprime avec succes");
    } catch (error) {
      console.error("Delete player error:", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la suppression");
    } finally {
      setLoading(false);
    }
  }

  async function handleAddPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const result = await createPaymentAction({
      team_id: teamId,
      montant: paiementMontant,
      mode: paiementMode as "espece" | "virement" | "cheque" | "autre",
      admin_id: null,
    });

    if (!result.success) {
      toast.error(result.error || "Erreur lors du paiement");
      setLoading(false);
      return;
    }

    const [teamResult, paymentsResult] = await Promise.all([
      getTeamDetailAction(teamId),
      listPaymentsAction(teamId),
    ]);

    if (teamResult.success && teamResult.data) setTeamState(teamResult.data);
    if (paymentsResult.success && paymentsResult.data) setPayments(paymentsResult.data);

    setPaiementMontant(0);
    setLoading(false);
    toast.success("Paiement ajoute avec succes");
  }

  const paymentStatus = paymentStatusConfig[teamState.statut_paiement];

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-4">
      <section className="flex items-center justify-between ">
        <div className="flex items-start gap-3">
          <div className="min-w-0">
            <h1 className="truncate">{teamState.nom}</h1>
          </div>
        </div>
        <Button className="mb-2 px-2" variant="ghost" onClick={() => router.push(ROUTES.ADMIN.TEAMS)}>
          <MoveLeft className="size-4" />
          Retour
        </Button>

      </section>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-lg border border-border p-3">
          <div className="mb-4 flex gap-3 sitems-center justify-between">
            <div>
              <h2>Joueurs</h2>
              <p className="text-sm text-muted-foreground">{players.length} / 5 inscrits</p>
            </div>
            <Dialog open={isAddPlayerModalOpen} onOpenChange={(open) => {
              setIsAddPlayerModalOpen(open);
              if (!open) resetAddPlayerForm();
            }}>
              <DialogTrigger>
                <Button className="w-full sm:w-auto" variant="outline">
                  <PlusIcon className="size-4" />
                  Joueur
                </Button>
              </DialogTrigger>
              <DialogContent className="rounded-lg border-border bg-[#181830] p-4">
                <DialogTitle>Ajouter un joueur</DialogTitle>
                <PlayerForm
                  loading={loading}
                  prenom={addPlayerPrenom}
                  nom={addPlayerNom}
                  role={addPlayerRole}
                  preview={addPlayerPhotoPreview}
                  submitLabel="Ajouter"
                  photoRequired
                  onSubmit={handleAddPlayer}
                  onPrenomChange={setAddPlayerPrenom}
                  onNomChange={setAddPlayerNom}
                  onRoleChange={setAddPlayerRole}
                  onPhotoChange={handleAddPlayerPhotoChange}
                  onCancel={() => setIsAddPlayerModalOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {players.length > 0 ? (
              players.map((player) => (
                <article key={player.id} className="rounded-lg border border-border bg-gray-900 p-3 transition-colors hover:bg-[#1e1e3a]">
                  <div className="flex items-center gap-3">
                    <img
                      src={player.photo_url}
                      alt={`${player.prenom} ${player.nom}`}
                      className="size-14 rounded-full object-cover ring-2 ring-[#7b8fff]/25"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{player.prenom} {player.nom}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Inscrit le {formatDate(player.created_at)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[#7b8fff]/20 bg-[#252545] px-3 py-1 text-xs font-medium text-foreground">
                      {roleLabel(player.role)}
                    </span>
                    <div className="flex gap-1.5">
                      <Dialog>
                        <DialogTrigger>
                          <Button type="button" variant="outline" size="icon-sm" aria-label={`Voir ${player.prenom}`}>
                            <Eye className="size-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="rounded-lg border-border bg-[#181830] p-4">
                          <img
                            src={player.photo_url}
                            alt={`${player.prenom} ${player.nom}`}
                            className="mx-auto h-72 w-full max-w-[18rem] rounded-lg object-cover"
                          />
                          <div className="text-center">
                            <p className="text-lg font-semibold text-white">{player.prenom} {player.nom}</p>
                            <p className="text-sm text-muted-foreground">{roleLabel(player.role)}</p>
                            <p className="mt-1 text-sm text-muted-foreground">Inscrit le {formatDate(player.created_at)}</p>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Button type="button" variant="outline" size="icon-sm" onClick={() => openEditPlayerModal(player)} aria-label={`Modifier ${player.prenom}`}>
                        <Edit3 className="size-4" />
                      </Button>
                      <Button type="button" variant="destructive" size="icon-sm" onClick={() => handleDeletePlayer(player.id, `${player.prenom} ${player.nom}`)} aria-label={`Supprimer ${player.prenom}`}>
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-[#7b8fff]/30 bg-[#111128] p-6 text-center text-sm text-muted-foreground sm:col-span-2">
                Aucun joueur ajoute pour le moment.
              </div>
            )}
          </div>

          <Dialog open={isEditPlayerModalOpen} onOpenChange={(open) => {
            setIsEditPlayerModalOpen(open);
            if (!open) resetEditPlayerForm();
          }}>
            <DialogContent className="rounded-lg border-border bg-[#181830] p-4">
              <DialogTitle>Modifier le joueur</DialogTitle>
              <PlayerForm
                loading={loading}
                prenom={editPlayerPrenom}
                nom={editPlayerNom}
                role={editPlayerRole}
                preview={editPlayerPhotoPreview}
                submitLabel="Enregistrer"
                onSubmit={handleUpdatePlayer}
                onPrenomChange={setEditPlayerPrenom}
                onNomChange={setEditPlayerNom}
                onRoleChange={setEditPlayerRole}
                onPhotoChange={handleEditPlayerPhotoChange}
                onCancel={() => setIsEditPlayerModalOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </section>

        <section className="rounded-lg border border-border p-3">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2>Paiements</h2>
              <p className="mt-1 text-sm text-muted-foreground">Suivi manuel des reglements.</p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${paymentStatus.className}`}>
              {paymentStatus.label}
            </span>
          </div>

          <div className="mb-5 grid max-h-64 gap-3 overflow-y-auto">
            {payments.length > 0 ? (
              payments.map((payment) => (
                <article key={payment.id} className="rounded-lg border border-border bg-gray-900 p-3 transition-colors hover:bg-[#252545]">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-lg font-semibold text-white">{payment.montant} MGA</p>
                    <span className="rounded-full border border-[#7b8fff]/20 bg-[#252545] px-3 py-1 text-xs text-muted-foreground">
                      {payment.mode}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">Le {formatDate(payment.date)}</p>
                </article>
              ))
            ) : (
              <div className="rounded-lg border border-dashed border-[#7b8fff]/30 bg-[#111128] p-6 text-center text-sm text-muted-foreground">
                Aucun paiement enregistre.
              </div>
            )}
          </div>

          <form onSubmit={handleAddPayment} className="grid gap-4 border-t border-border pt-4">
            <div>
              <Label htmlFor="montant" className="text-sm font-semibold text-foreground">Montant (MGA)</Label>
              <Input
                id="montant"
                type="number"
                step="0.01"
                value={paiementMontant}
                onChange={(event) => setPaiementMontant(parseFloat(event.target.value) || 0)}
                placeholder="0.00"
                required
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="mode" className="text-sm font-semibold text-foreground">Mode de paiement</Label>
              <select
                id="mode"
                value={paiementMode}
                onChange={(event) => setPaiementMode(event.target.value)}
                className="mt-2 block h-9 w-full rounded-lg border border-border bg-[#111128]/80 px-3 text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="espece">Especes</option>
                <option value="virement">Virement</option>
                <option value="cheque">Cheque</option>
                <option value="autre">Autre</option>
              </select>
            </div>
            <Button disabled={loading} type="submit" className="w-full">
              <Wallet className="size-4" />
              {loading ? "Chargement..." : "Valider"}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}

function PlayerForm({
  loading,
  prenom,
  nom,
  role,
  preview,
  submitLabel,
  photoRequired = false,
  onSubmit,
  onPrenomChange,
  onNomChange,
  onRoleChange,
  onPhotoChange,
  onCancel,
}: {
  loading: boolean;
  prenom: string;
  nom: string;
  role: PlayerRole;
  preview: string | null;
  submitLabel: string;
  photoRequired?: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onPrenomChange: (value: string) => void;
  onNomChange: (value: string) => void;
  onRoleChange: (value: PlayerRole) => void;
  onPhotoChange: (file: File | null) => void;
  onCancel: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="mt-4 grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${submitLabel}-prenom`} className="text-sm font-semibold text-foreground">Prenom</Label>
          <Input
            id={`${submitLabel}-prenom`}
            value={prenom}
            onChange={(event) => onPrenomChange(event.target.value)}
            placeholder="Ex: Jean"
            required
            className="mt-2"
          />
        </div>
        <div>
          <Label htmlFor={`${submitLabel}-nom`} className="text-sm font-semibold text-foreground">Nom</Label>
          <Input
            id={`${submitLabel}-nom`}
            value={nom}
            onChange={(event) => onNomChange(event.target.value)}
            placeholder="Ex: Dupont"
            required
            className="mt-2"
          />
        </div>
      </div>

      <div>
        <Label htmlFor={`${submitLabel}-photo`} className="text-sm font-semibold text-foreground">Photo du joueur</Label>
        <Input
          id={`${submitLabel}-photo`}
          type="file"
          accept="image/*"
          onChange={(event) => onPhotoChange(event.target.files?.[0] ?? null)}
          required={photoRequired}
          className="mt-2"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Selectionne une image depuis ton appareil.
        </p>
      </div>

      {preview ? (
        <div className="rounded-lg border border-border bg-[#111128] p-2">
          <img src={preview} alt="Previsualisation" className="h-40 w-full rounded-lg object-cover" />
        </div>
      ) : null}

      <div>
        <Label htmlFor={`${submitLabel}-role`} className="text-sm font-semibold text-foreground">Role du joueur</Label>
        <select
          id={`${submitLabel}-role`}
          value={role}
          onChange={(event) => onRoleChange(event.target.value as PlayerRole)}
          className="mt-2 block h-9 w-full rounded-lg border border-border bg-[#111128]/80 px-3 text-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
        >
          <option value="joueur">Joueur</option>
          <option value="capitaine">Capitaine</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" disabled={loading}>
          {submitLabel === "Enregistrer" ? <Save className="size-4" /> : <Plus className="size-4" />}
          {loading ? "Chargement..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
