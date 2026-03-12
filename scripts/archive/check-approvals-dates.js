const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function checkApprovalDates() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI not found in environment variables');
    process.exit(1);
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db(process.env.MONGODB_DB || 'koto');
    
    // Get all approval requests
    const approvals = await db.collection('approval_requests')
      .find({})
      .sort({ _id: -1 })
      .limit(10)
      .toArray();
    
    console.log(`\nFound ${approvals.length} recent approval requests:\n`);
    
    approvals.forEach((approval, index) => {
      console.log(`Approval ${index + 1}:`);
      console.log(`  ID: ${approval._id}`);
      console.log(`  Type: ${approval.type}`);
      console.log(`  Status: ${approval.status}`);
      console.log(`  created_at: ${approval.created_at}`);
      console.log(`  created_at type: ${typeof approval.created_at}`);
      console.log(`  created_at is Date: ${approval.created_at instanceof Date}`);
      
      // Check if created_at exists and is valid
      if (approval.created_at) {
        const date = new Date(approval.created_at);
        console.log(`  Parsed date: ${date}`);
        console.log(`  ISO String: ${date.toISOString()}`);
        console.log(`  Time ago: ${getTimeAgo(date)}`);
      } else {
        console.log(`  ⚠️  No created_at field!`);
      }
      
      // Check MongoDB ObjectId timestamp (fallback)
      const idTimestamp = approval._id.getTimestamp();
      console.log(`  ObjectId timestamp: ${idTimestamp}`);
      console.log(`  ObjectId time ago: ${getTimeAgo(idTimestamp)}`);
      
      console.log('---');
    });
    
    // Fix approvals without proper created_at
    const approvalsWithoutDate = await db.collection('approval_requests')
      .find({ created_at: { $exists: false } })
      .toArray();
    
    if (approvalsWithoutDate.length > 0) {
      console.log(`\n⚠️  Found ${approvalsWithoutDate.length} approvals without created_at field`);
      console.log('Would you like to fix them using ObjectId timestamps? (This script doesn\'t auto-fix)');
      
      // Show what would be fixed
      for (const approval of approvalsWithoutDate) {
        const timestamp = approval._id.getTimestamp();
        console.log(`  - ${approval._id}: Would set created_at to ${timestamp}`);
      }
    }
    
    // Check for future dates or very old dates
    const now = new Date();
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const problematicDates = await db.collection('approval_requests')
      .find({
        $or: [
          { created_at: { $gt: now } }, // Future dates
          { created_at: { $lt: oneMonthAgo } } // Very old dates
        ]
      })
      .toArray();
    
    if (problematicDates.length > 0) {
      console.log(`\n⚠️  Found ${problematicDates.length} approvals with problematic dates:`);
      problematicDates.forEach(approval => {
        console.log(`  - ${approval._id}: ${approval.created_at} (${getTimeAgo(new Date(approval.created_at))})`);
      });
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
    console.log('\nDisconnected from MongoDB');
  }
}

function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffMins > 0) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  return 'just now';
}

checkApprovalDates();