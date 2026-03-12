const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function checkDuplicates() {
  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('koto');
    
    // Find all translation keys
    const allKeys = await db.collection('translation_keys').find({}).toArray();
    
    // Group by key name to find duplicates
    const keyGroups = {};
    allKeys.forEach(key => {
      const keyName = key.key;
      if (!keyGroups[keyName]) {
        keyGroups[keyName] = [];
      }
      keyGroups[keyName].push(key);
    });
    
    // Find keys that have duplicates
    console.log('=== Checking for duplicate keys ===\n');
    let hasDuplicates = false;
    
    Object.entries(keyGroups).forEach(([keyName, keys]) => {
      if (keys.length > 1) {
        hasDuplicates = true;
        console.log(`DUPLICATE KEY: "${keyName}" appears ${keys.length} times:`);
        keys.forEach((key, index) => {
          console.log(`  ${index + 1}. ID: ${key._id.toString()}`);
          console.log(`     Project ID: ${key.project_id}`);
          console.log(`     Namespace: ${key.namespace || 'default'}`);
          console.log(`     Translations:`, JSON.stringify(key.translations || {}, null, 2));
          console.log(`     Updated: ${key.updated_at}`);
          console.log('');
        });
      }
    });
    
    if (!hasDuplicates) {
      console.log('No duplicate keys found.');
    } else {
      console.log('\n=== Summary ===');
      const duplicateCount = Object.entries(keyGroups).filter(([, keys]) => keys.length > 1).length;
      console.log(`Found ${duplicateCount} keys with duplicates.`);
      
      // Check specifically for auth.logout
      if (keyGroups['auth.logout'] && keyGroups['auth.logout'].length > 1) {
        console.log('\n=== auth.logout duplicates detail ===');
        keyGroups['auth.logout'].forEach(key => {
          console.log(`ID: ${key._id.toString()}, French translation: ${key.translations?.fr}`);
        });
      }
    }
    
    // Total key count
    console.log(`\nTotal keys in database: ${allKeys.length}`);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

checkDuplicates();