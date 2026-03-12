import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';
import { createHash } from 'crypto';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI is not defined in environment variables');
  process.exit(1);
}

// Generate a unique ID similar to Supabase format
function generateUserId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function addUser(email: string, name?: string) {
  const mongoClient = new MongoClient(MONGODB_URI);

  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoClient.connect();
    const db = mongoClient.db(process.env.MONGODB_DB || 'koto');
    
    // Check if user already exists
    const existingUser = await db.collection('users').findOne({ 
      email: email.toLowerCase() 
    });
    
    if (existingUser) {
      console.log('⚠️  User already exists:', email);
      console.log('   ID:', existingUser.id);
      return;
    }
    
    // Create new user
    const newUser = {
      id: generateUserId(),
      email: email.toLowerCase(),
      name: name || email.split('@')[0],
      avatar_url: null,
      created_at: new Date(),
      updated_at: new Date(),
      metadata: {}
    };
    
    await db.collection('users').insertOne(newUser);
    console.log('✅ User created successfully!');
    console.log('   Email:', newUser.email);
    console.log('   Name:', newUser.name);
    console.log('   ID:', newUser.id);
    
  } catch (error) {
    console.error('❌ Error adding user:', error);
  } finally {
    await mongoClient.close();
    console.log('👋 Disconnected from MongoDB');
  }
}

// Get command line arguments
const args = process.argv.slice(2);
const email = args[0];
const name = args[1];

if (!email) {
  console.log('Usage: npx tsx scripts/add-user-mongodb.ts <email> [name]');
  console.log('Example: npx tsx scripts/add-user-mongodb.ts kea0811+1@hotmail.com "Test User"');
  process.exit(1);
}

// Add the user
addUser(email, name);