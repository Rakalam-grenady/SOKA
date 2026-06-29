/**
 * Site-wide configuration
 */

import { ROUTES } from '@/lib/constants/routes';

export const siteConfig = {
  name: 'ANTADY Soka',
  description: 'Tournament management platform for 3x3 football',
  routes: ROUTES,
  navigation: [
    {
      label: 'Home',
      href: ROUTES.HOME,
    },
  ],
  adminNavigation: [
    {
      label: 'Équipes',
      href: ROUTES.ADMIN.TEAMS,
    },
    {
      label: 'Paramètres',
      href: ROUTES.ADMIN.CONFIG,
    },
  ],
};

export type SiteConfig = typeof siteConfig;
