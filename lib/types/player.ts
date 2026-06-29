/**
 * Player types
 */
export type PlayerRole = 'joueur' | 'capitaine';



export type Player = {
  id: string;
  team_id: string;
  prenom: string;
  nom: string;
  photo_url: string;
  created_at: string;
  role: PlayerRole;
};

export type CreatePlayerInput = Omit<Player, 'id' | 'created_at'>;
export type UpdatePlayerInput = Partial<CreatePlayerInput>;
