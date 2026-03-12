import { createClient } from '@supabase/supabase-js';
import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI!;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!MONGODB_URI || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing required environment variables');
  console.log('Required: MONGODB_URI, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

async function syncUsers() {
  const mongoClient = new MongoClient(MONGODB_URI);
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoClient.connect();
    const db = mongoClient.db();
    
    console.log('📥 Fetching users from Supabase...');
    
    // Get all users from Supabase using the admin API
    const { data: users, error } = await supabase.auth.admin.listUsers();
    
    if (error) {
      console.error('❌ Error fetching users from Supabase:', error);
      return;
    }
    
    console.log(`Found ${users.users.length} users in Supabase`);
    
    let created = 0;
    let updated = 0;
    let skipped = 0;
    
    for (const user of users.users) {
      // Check if user already exists in MongoDB
      const existingUser = await db.collection('users').findOne({ id: user.id });
      
      if (!existingUser) {
        // Create user in MongoDB
        const newUser = {
          id: user.id,
          email: user.email?.toLowerCase() || '',
          name: user.user_metadata?.full_name || 
                user.user_metadata?.name || 
                user.email?.split('@')[0] || 'User',
          avatar_url: user.user_metadata?.avatar_url || null,
          created_at: new Date(user.created_at || Date.now()),
          updated_at: new Date(),
          metadata: user.user_metadata || {}
        };
        
        await db.collection('users').insertOne(newUser);
        console.log(`✅ Created user: ${newUser.email}`);
        created++;
      } else {
        // Update existing user
        const updates = {
          email: user.email?.toLowerCase() || existingUser.email,
          name: user.user_metadata?.full_name || 
                user.user_metadata?.name || 
                existingUser.name,
          avatar_url: user.user_metadata?.avatar_url || existingUser.avatar_url,
          updated_at: new Date()
        };
        
        // Check if any updates are needed
        if (existingUser.email !== updates.email || 
            existingUser.name !== updates.name ||
            existingUser.avatar_url !== updates.avatar_url) {
          
          await db.collection('users').updateOne(
            { id: user.id },
            { $set: updates }
          );
          console.log(`🔄 Updated user: ${updates.email}`);
          updated++;
        } else {
          skipped++;
        }
      }
    }
    
    console.log('\n✨ Sync completed!');
    console.log(`📊 Results: ${created} created, ${updated} updated, ${skipped} unchanged`);
    
  } catch (error) {
    console.error('❌ Error syncing users:', error);
  } finally {
    await mongoClient.close();
    console.log('👋 Disconnected from MongoDB');
  }
}

// Run the sync
syncUsers();