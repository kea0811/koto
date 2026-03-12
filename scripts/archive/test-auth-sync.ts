import { createClient } from '@supabase/supabase-js';
import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI!;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

async function testAuthSync() {
  const mongoClient = new MongoClient(MONGODB_URI);
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoClient.connect();
    const db = mongoClient.db('koto');
    
    // Try to sign in with the test user
    console.log('📥 Attempting to sign in with test user...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'kea0811+1@hotmail.com',
      password: 'Test123!@#' // You'll need to provide the actual password
    });
    
    if (authError) {
      console.error('❌ Authentication failed:', authError.message);
      console.log('Please make sure the user exists and the password is correct.');
      return;
    }
    
    console.log('✅ Successfully authenticated:', authData.user?.email);
    
    // Now simulate the sync that would happen on login
    const user = authData.user;
    if (user) {
      // Check if user exists in MongoDB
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
        console.log('✅ User synced to MongoDB:', newUser.email);
      } else {
        console.log('ℹ️  User already exists in MongoDB:', existingUser.email);
        
        // Update existing user
        await db.collection('users').updateOne(
          { id: user.id },
          { 
            $set: { 
              email: user.email?.toLowerCase() || existingUser.email,
              name: user.user_metadata?.full_name || 
                    user.user_metadata?.name || 
                    existingUser.name,
              avatar_url: user.user_metadata?.avatar_url || existingUser.avatar_url,
              updated_at: new Date()
            }
          }
        );
        console.log('✅ User updated in MongoDB');
      }
    }
    
    // Sign out
    await supabase.auth.signOut();
    console.log('👋 Signed out from Supabase');
    
  } catch (error) {
    console.error('❌ Error during test:', error);
  } finally {
    await mongoClient.close();
    console.log('👋 Disconnected from MongoDB');
  }
}

// Run the test
console.log('Starting auth sync test...');
console.log('NOTE: This test requires a valid user password. Update the script with the correct password.');
testAuthSync();