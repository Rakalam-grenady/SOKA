import { notFound } from "next/navigation";
import { getTeamDetailAction } from "@/app/actions/teams/detail";
import { listPlayersAction } from "@/app/actions/players/list";
import { listPaymentsAction } from "@/app/actions/payments/list";
import TeamDetailClient from "../../../../components/TeamDetailClient";
import type { Team } from "@/lib/types/team";
import type { Player } from "@/lib/types/player";
import type { Paiement } from "@/lib/types/payment";

interface TeamDetailPageProps {
  params: Promise<{   
    id: string;
  }>;
}

export default async function TeamDetailPage({ params }: TeamDetailPageProps) {
  const { id } = await params;

  const [teamResult, playersResult, paymentsResult] = await Promise.all([
    getTeamDetailAction(id),
    listPlayersAction(id),
    listPaymentsAction(id),
  ]);

  if (!teamResult.success || !teamResult.data) {
    notFound();
  }

  const team: Team = teamResult.data;
  const players: Player[] = playersResult.success && playersResult.data ? playersResult.data : [];
  const payments: Paiement[] = paymentsResult.success && paymentsResult.data ? paymentsResult.data : [];

  return (
    <TeamDetailClient
      team={team}
      initialPlayers={players}
      initialPayments={payments}
      teamId={id}
    />
  );
}
