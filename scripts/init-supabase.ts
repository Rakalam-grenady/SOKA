/**
 * Script d'initialisation Supabase
 * Crée les buckets de stockage nécessaires pour l'application
 * 
 * Usage: npx ts-node scripts/init-supabase.ts
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variables d\'environnement manquantes:');
  console.error('   - NEXT_PUBLIC_SUPABASE_URL');
  console.error('   - SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const BUCKETS = [
  {
    name: 'player-photos',
    public: true,
    description: 'Photos des joueurs',
  },
  {
    name: 'team-logos',
    public: true,
    description: 'Logos des équipes',
  },
];

async function initializeBuckets() {
  console.log('🚀 Initialisation des buckets Supabase...\n');

  for (const bucket of BUCKETS) {
    try {
      // Essayer de créer le bucket
      const { data, error } = await supabase.storage.createBucket(bucket.name, {
        public: bucket.public,
      });

      if (error) {
        // Si le bucket existe déjà, c'est normal
        if (error.message.includes('already exists')) {
          console.log(`✅ Bucket "${bucket.name}" existe déjà`);
        } else {
          console.error(`❌ Erreur pour le bucket "${bucket.name}":`, error.message);
        }
      } else {
        console.log(`✅ Bucket "${bucket.name}" créé avec succès`);
      }
    } catch (err) {
      console.error(`❌ Erreur lors de la création du bucket "${bucket.name}":`, err);
    }
  }

  console.log('\n✨ Initialisation terminée!');
}

initializeBuckets();
