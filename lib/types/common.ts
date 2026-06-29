/**
 * Common types used across the application
 */

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
};

export type PaginatedResponse<T> = ApiResponse<{
  items: T[];
  total: number;
  page: number;
  limit: number;
}>;

export type StatusType = 'paye' | 'en_cours' | 'non_paye';

export const StatusLabels: Record<StatusType, string> = {
  paye: 'Payé',
  en_cours: 'En cours',
  non_paye: 'Non payé',
};
