const { MongoClient, ObjectId } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;
const userId = process.env.ADMIN_USER_ID;
const userEmail = process.env.ADMIN_EMAIL || 'admin@example.com';

async function fixAllProjects() {
  const client = await MongoClient.connect(MONGODB_URI);
  const db = client.db('koto');
  
  console.log('Finding all projects without proper team members...\n');
  
  // Find all projects
  const projects = await db.collection('projects').find({}).toArray();
  
  for (const project of projects) {
    const hasUser = project.team_members && project.team_members.some(
      member => member.user_id === userId
    );
    
    if (!hasUser) {
      console.log(`Fixing project: ${project.name} (${project._id})`);
      
      // Add user as team member
      const teamMember = {
        user_id: userId,
        email: userEmail,
        role: 'admin',
        joined_at: new Date()
      };
      
      const result = await db.collection('projects').updateOne(
        { _id: project._id },
        { 
          $addToSet: { 
            team_members: teamMember
          }
        }
      );
      
      if (result.modifiedCount > 0) {
        console.log(`✅ Added user to project: ${project.name}`);
      }
    } else {
      console.log(`✓ Project already has user: ${project.name}`);
    }
  }
  
  console.log('\n--- Summary ---');
  const updatedProjects = await db.collection('projects').find({
    'team_members.user_id': userId
  }).toArray();
  
  console.log(`User now has access to ${updatedProjects.length} projects:`);
  updatedProjects.forEach(p => {
    console.log(`  - ${p.name} (${p._id})`);
  });
  
  await client.close();
}

fixAllProjects().catch(console.error);