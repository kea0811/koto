const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function checkTranslation() {
  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('koto');
    
    // Check specific key
    const keyId = '68b66aef7dfaddda815cba5d'; // auth.logout
    
    const key = await db.collection('translation_keys').findOne({ 
      _id: new ObjectId(keyId) 
    });
    
    console.log('Translation key:', {
      id: key._id.toString(),
      key: key.key,
      translations: key.translations,
      updated_at: key.updated_at
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

checkTranslation();