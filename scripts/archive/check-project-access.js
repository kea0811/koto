const { MongoClient, ObjectId } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;
const projectId = '68a8b4020a759debd3fd4a4e';
const userId = process.env.ADMIN_USER_ID;

async function checkAccess() {
  const client = await MongoClient.connect(MONGODB_URI);
  const db = client.db('koto');
  
  console.log('Checking project:', projectId);
  console.log('For user:', userId);
  console.log('---');
  
  // First, check if project exists
  const project = await db.collection('projects').findOne({
    _id: new ObjectId(projectId)
  });
  
  if (!project) {
    console.log('❌ Project not found');
    await client.close();
    return;
  }
  
  console.log('✅ Project found:', project.name);
  console.log('Team members:', JSON.stringify(project.team_members, null, 2));
  console.log('---');
  
  // Check if user is in team members
  const hasAccess = project.team_members && project.team_members.some(
    member => member.user_id === userId
  );
  
  if (hasAccess) {
    console.log('✅ User has access to this project');
  } else {
    console.log('❌ User does NOT have access to this project');
    console.log('\nTo fix this, we need to add the user to team_members');
  }
  
  // Also check existing API keys for this project
  const apiKeys = await db.collection('api_keys').find({
    project_id: projectId
  }).toArray();
  
  console.log('\nExisting API keys for this project:', apiKeys.length);
  
  await client.close();
}

checkAccess().catch(console.error);