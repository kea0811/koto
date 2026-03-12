import { createClient } from '@supabase/supabase-js';
import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI!;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!MONGODB_URI || !SUPABASE_URL) {
  console.error('❌ Missing required environment variables');
  process.exit(1);
}

async function syncUserById(userIdOrEmail: string) {
  const mongoClient = new MongoClient(MONGODB_URI);
  
  // Use anon key if service key not available
  const supabaseKey = SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const supabase = createClient(SUPABASE_URL, supabaseKey);

  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoClient.connect();
    const db = mongoClient.db();
    
    // First, check if this user already exists in MongoDB
    const existingUser = await db.collection('users').findOne({
      $or: [
        { id: userIdOrEmail },
        { email: userIdOrEmail.toLowerCase() }
      ]
    });
    
    if (existingUser) {
      console.log('✅ User already exists in MongoDB:');
      console.log('   ID:', existingUser.id);
      console.log('   Email:', existingUser.email);
      console.log('   Name:', existingUser.name);
      return;
    }
    
    // If we have service key, we can look up any user
    if (SUPABASE_SERVICE_KEY) {
      console.log('📥 Looking up user in Supabase (admin mode)...');
      
      // Try to get user by ID
      const { data: { users }, error } = await supabase.auth.admin.listUsers();
      
      if (error) {
        console.error('❌ Error fetching users:', error);
        return;
      }
      
      const user = users.find(u => 
        u.id === userIdOrEmail || 
        u.email?.toLowerCase() === userIdOrEmail.toLowerCase()
      );
      
      if (user) {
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
        console.log('✅ User synced to MongoDB:');
        console.log('   ID:', newUser.id);
        console.log('   Email:', newUser.email);
        console.log('   Name:', newUser.name);
      } else {
        console.log('❌ User not found in Supabase');
      }
    } else {
      console.log('⚠️  Service role key not configured');
      console.log('   Cannot look up users from Supabase without service role key');
      console.log('   Users will be synced automatically when they log in');
      console.log('');
      console.log('   To get the service role key:');
      console.log('   1. Go to your Supabase dashboard');
      console.log('   2. Navigate to Settings → API');
      console.log('   3. Copy the "service_role" secret key');
      console.log('   4. Add to .env.local as SUPABASE_SERVICE_ROLE_KEY');
    }
    
  } catch (error) {
    console.error('❌ Error syncing user:', error);
  } finally {
    await mongoClient.close();
    console.log('👋 Disconnected from MongoDB');
  }
}

// Get command line arguments
const args = process.argv.slice(2);
const userIdOrEmail = args[0];

if (!userIdOrEmail) {
  console.log('Usage: npx tsx scripts/sync-user-by-id.ts <user-id-or-email>');
  console.log('Example: npx tsx scripts/sync-user-by-id.ts abc-123-def');
  console.log('Example: npx tsx scripts/sync-user-by-id.ts user@example.com');
  process.exit(1);
}

// Sync the user
syncUserById(userIdOrEmail);