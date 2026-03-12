import { connectToDatabase } from '@/lib/mongodb';
import { createClient } from '@/lib/supabase/server';

/**
 * Syncs a Supabase user to MongoDB users collection
 * This ensures we have a record of all users for team features
 */
export async function syncUserToMongoDB(userId: string) {
  try {
    console.log('Syncing user to MongoDB:', userId);
    const supabase = await createClient();
    
    // Get user from Supabase auth using the regular API
    const { data: sessionData } = await supabase.auth.getUser();
    
    if (!sessionData.user || sessionData.user.id !== userId) {
      console.error('User not found or mismatch in Supabase:', userId);
      return null;
    }
    
    const { db } = await connectToDatabase();
    
    // Check if user already exists in MongoDB
    const existingUser = await db.collection('users').findOne({ id: sessionData.user.id });
    
    if (!existingUser) {
      // Create user in MongoDB
      const newUser = {
        id: sessionData.user.id,
        email: sessionData.user.email?.toLowerCase() || '',
        name: sessionData.user.user_metadata?.full_name || 
              sessionData.user.user_metadata?.name || 
              sessionData.user.email?.split('@')[0] || 'User',
        avatar_url: sessionData.user.user_metadata?.avatar_url || null,
        created_at: new Date(sessionData.user.created_at || Date.now()),
        updated_at: new Date(),
        metadata: sessionData.user.user_metadata || {}
      };
      
      await db.collection('users').insertOne(newUser);
      console.log('Created new user in MongoDB:', newUser.email);
      return newUser;
    } else {
      // Update existing user
      await db.collection('users').updateOne(
        { id: sessionData.user.id },
        { 
          $set: { 
            email: sessionData.user.email?.toLowerCase() || existingUser.email,
            name: sessionData.user.user_metadata?.full_name || 
                  sessionData.user.user_metadata?.name || 
                  existingUser.name,
            avatar_url: sessionData.user.user_metadata?.avatar_url || existingUser.avatar_url,
            updated_at: new Date()
          }
        }
      );
      return existingUser;
    }
  } catch (error) {
    console.error('Error syncing user to MongoDB:', error);
    return null;
  }
}

/**
 * Ensures a user exists in MongoDB by email
 * Used when we need to look up users who might not have been synced yet
 */
export async function ensureUserInMongoDB(email: string) {
  try {
    const { db } = await connectToDatabase();
    
    // Check if user already exists
    const existingUser = await db.collection('users').findOne({ 
      email: email.toLowerCase() 
    });
    
    if (existingUser) {
      return existingUser;
    }
    
    // If user doesn't exist in MongoDB, they need to log in first
    // to sync their account
    
    return null;
  } catch (error) {
    console.error('Error ensuring user in MongoDB:', error);
    return null;
  }
}