# 🪣 Configuration des Buckets Supabase

## Problème
Erreur lors de l'ajout d'un joueur: `Bucket not found`

Le bucket `player-photos` n'existe pas dans votre projet Supabase.

## Solution

### Option 1: Utiliser le script d'initialisation (Recommandé)

#### Étapes:

1. **Ajouter la clé de service dans `.env.local`**
   ```bash
   # Récupérez cette clé depuis Supabase Dashboard
   # Settings > API > Service Role Secret
   SUPABASE_SERVICE_ROLE_KEY=votre_clé_ici
   ```

2. **Installer les dépendances (si nécessaire)**
   ```bash
   npm install @supabase/supabase-js
   ```

3. **Exécuter le script d'initialisation**
   ```bash
   npx ts-node scripts/init-supabase.ts
   ```

   Vous devriez voir:
   ```
   🚀 Initialisation des buckets Supabase...
   ✅ Bucket "player-photos" créé avec succès
   ✅ Bucket "team-logos" créé avec succès
   ✨ Initialisation terminée!
   ```

### Option 2: Créer manuellement dans Supabase

1. Allez sur https://app.supabase.com
2. Sélectionnez votre projet
3. Allez dans **Storage** > **Buckets**
4. Cliquez sur **Create a new bucket**
5. Entrez le nom: `player-photos`
6. Réglez sur **Public** (cochez la case)
7. Cliquez **Create bucket**

Répétez pour `team-logos` (optionnel)

### Option 3: Créer via SQL (CLI)

```sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('player-photos', 'player-photos', true);
```

## 🔐 Permissions

Les buckets sont configurés en **PUBLIC**. Assurez-vous que c'est approprié pour votre cas d'usage.

Pour ajouter une sécurité supplémentaire, vous pouvez créer des policies RLS:

```sql
CREATE POLICY "Allow authenticated users to upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'player-photos');

CREATE POLICY "Allow public read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'player-photos');
```

## ✅ Vérification

Après création du bucket, l'ajout d'un joueur devrait fonctionner sans erreur.

## 📝 Structure des fichiers uploadés

```
player-photos/
├── players/
│   ├── {teamId}/
│   │   ├── {uuid}.jpg
│   │   └── {uuid}.png
```

## 🐛 Troubleshooting

Si vous recevez toujours l'erreur:

1. **Vérifiez que le bucket existe** dans Supabase Dashboard > Storage
2. **Confirmez que c'est PUBLIC** (visible dans les paramètres du bucket)
3. **Vérifiez `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`**
4. **Redémarrez le serveur** après les modifications

```bash
npm run dev
```

## 📚 Ressources

- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [RLS Policies](https://supabase.com/docs/guides/auth/row-level-security)
