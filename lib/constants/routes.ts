/**
 * Route constants
 */

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  ADMIN: {
    ROOT: '/admin',
    DASHBOARD: '/admin',
    TEAMS: '/admin/equipes',
    TEAMS_NEW: '/admin/equipes/nouvelle',
    CONFIG: '/admin/parametres',
    TOURNAMENT_FORMAT: '/admin/tournoi/format',
    TOURNAMENT_POOLS: '/admin/tournoi/poules',
    TOURNAMENT_MATCHES: '/admin/tournoi/matchs',
    TOURNAMENT_STANDINGS: '/admin/tournoi/classements',
    TOURNAMENT_QUALIFIERS: '/admin/tournoi/qualifies',
    TOURNAMENT_BRACKET: '/admin/tournoi/arbre',
  },
  VISITOR: {
    ROOT: '/visiteur',
    LIVE: '/visiteur/live',
    TEAMS: '/visiteur/equipes',
    POOLS: '/visiteur/poules',
    STANDINGS: '/visiteur/classements',
    QUALIFIERS: '/visiteur/qualifies',
    BRACKET: '/visiteur/arbre',
  },
  UNAUTHORIZED: '/unauthorized',
} as const;

export const PUBLIC_ROUTES = [ROUTES.HOME, ROUTES.LOGIN, ROUTES.VISITOR.ROOT];

export const PROTECTED_ROUTES = [ROUTES.ADMIN.ROOT];
