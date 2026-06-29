/**
 * Tournament related constants
 */

export const TOURNAMENT_STATUS = {
  PAID: 'paye',
  IN_PROGRESS: 'en_cours',
  NOT_PAID: 'non_paye',
} as const;

export const PAYMENT_STATUS_LABELS = {
  paye: 'Payé',
  en_cours: 'En cours',
  non_paye: 'Non payé',
} as const;

export const DEFAULT_FEES = {
  REGISTRATION: 10000, // CFA or currency unit
  CURRENCY: 'CFA',
};

export const TOURNAMENT_CONFIG_KEYS = {
  FRAIS_INSCRIPTION: 'frais_inscription',
  MAX_TEAMS: 'max_teams',
  START_DATE: 'start_date',
} as const;
