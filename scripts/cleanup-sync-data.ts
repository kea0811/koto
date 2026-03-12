import { connectToDatabase } from '../lib/mongodb';

async function cleanupSyncData() {
  const { db } = await connectToDatabase();
  
  console.log('🧹 Cleaning up sync-related data...');
  
  // Remove "Auto-synced" descriptions from namespaces
  const namespaceResult = await db.collection('namespaces').updateMany(
    { description: 'Auto-synced from existing keys' },
    { $set: { description: '' } }
  );
  
  console.log(`✅ Updated ${namespaceResult.modifiedCount} namespace descriptions`);
  
  // Remove sync-related activities
  const activityResult = await db.collection('activities').deleteMany({
    action: { $regex: /^Synced \d+ namespaces from existing keys$/ }
  });
  
  console.log(`✅ Removed ${activityResult.deletedCount} sync activities`);
  
  console.log('✨ Cleanup complete!');
  process.exit(0);
}

cleanupSyncData().catch(console.error);