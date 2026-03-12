const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function updateApiKeyPermissions() {
  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('koto');
    
    // API key should be passed as environment variable or command line argument
    const apiKey = process.env.API_KEY_TO_UPDATE || process.argv[2];
    
    if (!apiKey) {
      console.error('Please provide API key via API_KEY_TO_UPDATE env var or as command line argument');
      process.exit(1);
    }
    
    // First, check current permissions
    const currentKey = await db.collection('api_keys').findOne({ key: apiKey });
    console.log('Current API key:', JSON.stringify(currentKey, null, 2));
    
    // Update permissions to include write
    const result = await db.collection('api_keys').updateOne(
      { key: apiKey },
      {
        $set: {
          'permissions.write': true,
          'permissions.read': true,
          'permissions.delete': false,
          updated_at: new Date()
        }
      }
    );
    
    console.log('Update result:', result);
    
    // Verify the update
    const updatedKey = await db.collection('api_keys').findOne({ key: apiKey });
    console.log('Updated permissions:', updatedKey.permissions);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

updateApiKeyPermissions();