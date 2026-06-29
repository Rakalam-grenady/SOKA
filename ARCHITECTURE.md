# 📋 Architecture refactorisée - Guide d'utilisation

## Structure du projet

```
lib/
  ├── types/          # Types TypeScript réutilisables
  ├── services/       # Logique métier
  ├── constants/      # Constantes centralisées
  ├── utils/
  │   ├── validation.ts   # Schémas Zod
  │   ├── errors.ts       # Classes d'erreur
  │   └── cn.ts           # Classnames utility
  ├── supabase/       # Clients Supabase
  └── index.ts        # Exports centralisés

app/
  └── actions/        # Server Actions (par domaine)
      ├── teams/      # Actions équipes
      ├── config/     # Actions configuration
      └── auth/       # Actions auth
```

## Patterns d'utilisation

### 1. Créer une nouvelle action serveur

**❌ Ancien pattern:**
```typescript
// app/actions/teams.ts - tout dans un fichier
export async function getTeams() { ... }
export async function createTeam() { ... }
```

**✅ Nouveau pattern:**
```typescript
// app/actions/teams/list.ts
'use server';

import { listTeamsAction } from '@/lib/services/teams.service';

export async function myAction() {
  try {
    const result = await listTeamsAction();
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: getErrorMessage(error) };
  }
}
```

### 2. Utiliser les types centralisés

**❌ Ancien pattern:**
```typescript
type Team = {
  id: string;
  nom: string;
  // ... répété partout
};
```

**✅ Nouveau pattern:**
```typescript
import type { Team } from '@/lib/types';

// Ou import spécifique
import type { Team } from '@/lib/types/team';
```

### 3. Valider les données

**❌ Ancien pattern:**
```typescript
// Validation inline, pas de réutilisabilité
if (!nom || nom.length > 100) throw new Error('Invalid name');
```

**✅ Nouveau pattern:**
```typescript
import { validateTeamData, safeValidateTeam } from '@/lib/utils/validation';

// Mode strict (lève une exception)
const validated = validateTeamData(data);

// Mode safe (retourne un résultat)
const result = safeValidateTeam(data);
if (!result.success) {
  console.error(result.error.errors);
}
```

### 4. Gérer les erreurs

**❌ Ancien pattern:**
```typescript
if (error) {
  return { success: false, error: error.message };
}
```

**✅ Nouveau pattern:**
```typescript
import { AppError, ValidationError, NotFoundError, getErrorMessage } from '@/lib/utils/errors';

try {
  // ...
} catch (error) {
  const message = getErrorMessage(error);
  const code = isAppError(error) ? error.code : 'UNKNOWN';
  return { success: false, error: message, code };
}
```

### 5. Utiliser les constantes

**❌ Ancien pattern:**
```typescript
const url = '/admin';
const status = 'paye'; // Magic string
```

**✅ Nouveau pattern:**
```typescript
import { ROUTES, TOURNAMENT_STATUS } from '@/lib/constants';

const url = ROUTES.ADMIN.DASHBOARD;
const status = TOURNAMENT_STATUS.PAID;
```

## Ajouter une nouvelle feature

### Étape 1: Définir les types
```typescript
// lib/types/myfeature.ts
export type MyFeature = {
  id: string;
  name: string;
  // ...
};
```

### Étape 2: Créer le service
```typescript
// lib/services/myfeature.service.ts
'use server';

export async function getMyFeatures(supabase: SupabaseClient): Promise<MyFeature[]> {
  // ...
}
```

### Étape 3: Créer la validation
```typescript
// lib/utils/validation.ts - ajouter
export const MyFeatureSchema = z.object({
  name: z.string().min(1),
});
```

### Étape 4: Créer l'action
```typescript
// app/actions/myfeature/list.ts
'use server';

export async function listMyFeaturesAction(): Promise<ApiResponse<MyFeature[]>> {
  // ...
}
```

### Étape 5: Utiliser dans la page
```typescript
// app/admin/myfeature/page.tsx
'use client';

import { listMyFeaturesAction } from '@/app/actions/myfeature/list';

export default function MyFeaturePage() {
  useEffect(() => {
    listMyFeaturesAction().then(result => {
      if (result.success) {
        // ...
      }
    });
  }, []);
}
```

## Import helpers

Utilisez les index files pour des imports plus lisibles:

```typescript
// ✅ Bon - court et clair
import { Team, createTeamSchema } from '@/lib/types';
import { ROUTES, TOURNAMENT_STATUS } from '@/lib/constants';

// ❌ Moins idéal - imports longs
import { Team } from '@/lib/types/team';
import { ROUTES } from '@/lib/constants/routes';
import { TOURNAMENT_STATUS } from '@/lib/constants/tournament';
```

## Checklist pour chaque PR

- [ ] Types ajoutés à `lib/types/`
- [ ] Logique métier dans `lib/services/`
- [ ] Validation avec Zod dans `lib/utils/validation.ts`
- [ ] Actions serveur dans `app/actions/<domain>/`
- [ ] Constantes dans `lib/constants/` si applicable
- [ ] Erreurs typées utilisées (pas de `throw new Error()`)
- [ ] Types correctement exportés dans index files

## Variables d'environnement

Toutes les variables env sont validées via `env.ts`:

```typescript
import { env } from '@/env';

const url = env.NEXT_PUBLIC_SUPABASE_URL;
```

Ajouter une nouvelle var env:
1. Ajouter dans le schéma `env.ts`
2. Ajouter dans `.env.local`
3. Utiliser avec `env.<VAR_NAME>`

---

Cette architecture permet une meilleure:
- **Réutilisabilité** des types et logique
- **Maintenabilité** avec une séparation claire
- **Scalabilité** pour ajouter des features
- **Type-safety** à tous les niveaux
- **Consistency** dans le codebase
