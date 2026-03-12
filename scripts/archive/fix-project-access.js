const { MongoClient, ObjectId } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;
const projectId = '68a8b4020a759debd3fd4a4e';
const userId = process.env.ADMIN_USER_ID;
const userEmail = process.env.ADMIN_EMAIL || 'admin@example.com';

async function fixAccess() {
  const client = await MongoClient.connect(MONGODB_URI);
  const db = client.db('koto');
  
  console.log('Adding user to project team members...');
  
  // Update the project to add the user as a team member
  const result = await db.collection('projects').updateOne(
    { _id: new ObjectId(projectId) },
    { 
      $set: { 
        team_members: [
          {
            user_id: userId,
            email: userEmail,
            role: 'admin',
            joined_at: new Date()
          }
        ]
      }
    }
  );
  
  if (result.modifiedCount > 0) {
    console.log('✅ Successfully added user to project team members');
    
    // Verify the update
    const project = await db.collection('projects').findOne({
      _id: new ObjectId(projectId),
      'team_members.user_id': userId
    });
    
    if (project) {
      console.log('✅ Verified: User now has access to project:', project.name);
      console.log('Team members:', JSON.stringify(project.team_members, null, 2));
    }
  } else {
    console.log('❌ Failed to update project');
  }
  
  await client.close();
}

fixAccess().catch(console.error);