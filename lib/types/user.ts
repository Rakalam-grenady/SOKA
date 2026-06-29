/**
 * User and authentication types
 */

export type UserProfile = {
  id: string;
  email: string;
  role: 'admin' | 'user';
  created_at: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};
