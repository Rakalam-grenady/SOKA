# 🔄 Migration Guide - Ancienne vers Nouvelle Architecture

Ce guide montre comment migrer vos fichiers existants vers la nouvelle structure.

## Fichiers à supprimer

- `app/actions/teams.ts` - Déplacer vers `app/actions/teams/list.ts`
- `app/actions/config.ts` - Déplacer vers `app/actions/config/get.ts`

## Avant/Après: Teams Actions

### ❌ Ancien: `app/actions/teams.ts`
```typescript
'use server';

import { createClient } from '@/lib/supabase/server';

export async function getTeams() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('teams')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function createTeam(teamData: any) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('teams')
    .insert([teamData])
    .select()
    .single();

  if (error) throw error;
  return data;
}
```

### ✅ Nouveau: `app/actions/teams/list.ts`
```typescript
'use server';

import { createClient } from '@/lib/supabase/server';
import { getTeams, createTeam } from '@/lib/services/teams.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { Team, CreateTeamInput } from '@/lib/types';
import type { ApiResponse } from '@/lib/types/common';

export async function listTeamsAction(): Promise<ApiResponse<Team[]>> {
  try {
    const supabase = await createClient();
    const teams = await getTeams(supabase);
    return { success: true, data: teams };
  } catch (error) {
    return { 
      success: false, 
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN'
    };
  }
}

export async function createTeamAction(input: CreateTeamInput): Promise<ApiResponse<Team>> {
  try {
    const supabase = await createClient();
    const team = await createTeam(supabase, input);
    return { success: true, data: team };
  } catch (error) {
    return { 
      success: false, 
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN'
    };
  }
}
```

## Avant/Après: Config Actions

### ❌ Ancien: `app/actions/config.ts`
```typescript
'use server';

export async function getConfig(key: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('system_config')
    .select('*')
    .eq('key', key)
    .single();

  if (error) throw error;
  return data;
}

export async function updateFraisInscription(montant: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('system_config')
    .update({ value: { montant } })
    .eq('key', 'frais_inscription')
    .select();

  if (error) throw error;
  return data;
}
```

### ✅ Nouveau: `app/actions/config/get.ts`
```typescript
'use server';

import { createClient } from '@/lib/supabase/server';
import { 
  getConfig, 
  updateFraisInscription 
} from '@/lib/services/tournament.service';
import { isAppError, getErrorMessage } from '@/lib/utils/errors';
import type { ApiResponse } from '@/lib/types/common';
import type { FraisInscriptionConfig } from '@/lib/types';

export async function getConfigAction(key: string): Promise<ApiResponse<any>> {
  try {
    const supabase = await createClient();
    const config = await getConfig(supabase, key);
    return { success: true, data: config };
  } catch (error) {
    return { 
      success: false, 
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN'
    };
  }
}

export async function updateFraisInscriptionAction(
  fraisData: FraisInscriptionConfig
): Promise<ApiResponse<FraisInscriptionConfig>> {
  try {
    const supabase = await createClient();
    const frais = await updateFraisInscription(supabase, fraisData);
    return { success: true, data: frais };
  } catch (error) {
    return { 
      success: false, 
      error: getErrorMessage(error),
      code: isAppError(error) ? error.code : 'UNKNOWN'
    };
  }
}
```

## Comment utiliser les actions refactorisées

### ❌ Ancien: Direct throw/error
```typescript
// page.tsx
const teams = await getTeams(); // Peut lancer une erreur

// Ou avec try/catch
try {
  const teams = await getTeams();
} catch (error) {
  toast.error(error.message);
}
```

### ✅ Nouveau: Réponse structurée
```typescript
// page.tsx
const result = await listTeamsAction();

if (result.success) {
  const teams = result.data;
  // Utiliser les équipes
} else {
  toast.error(result.error);
}
```

## Checklist de migration

- [ ] Créer `lib/services/mondomaine.service.ts`
- [ ] Créer types dans `lib/types/mondomaine.ts`
- [ ] Créer actions dans `app/actions/mondomaine/`.
- [ ] Ajouter validation dans `lib/utils/validation.ts`
- [ ] Mettre à jour les imports dans les pages/composants
- [ ] Tester les actions refactorisées
- [ ] Supprimer les anciens fichiers `app/actions/*.ts`

## Notes importantes

1. **Pas de breaking changes** - Les anciennes actions peuvent coexister pendant la transition
2. **Graduel** - Migrez domaine par domaine, pas tout d'un coup
3. **Tests** - Vérifiez que chaque migration fonctionne avant de passer à la suivante
4. **Type-safety** - Les types TypeScript vous guideront lors de la migration
