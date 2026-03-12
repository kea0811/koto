const { MongoClient, ObjectId } = require('mongodb');

async function fixTeamOwnership() {
  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('koto');
    
    // The team leader user ID who should be the owner
    const teamLeaderId = process.env.ADMIN_USER_ID;
    
    // Find Team A
    const team = await db.collection('teams').findOne({ name: 'Team A' });
    
    if (team) {
      console.log('Found Team A:', {
        id: team._id.toString(),
        name: team.name,
        current_owner: team.owner_id,
        members: team.members
      });
      
      // Update Team A to have the correct owner
      const result = await db.collection('teams').updateOne(
        { _id: team._id },
        { 
          $set: { 
            owner_id: teamLeaderId,
            updated_at: new Date()
          }
        }
      );
      
      console.log('Updated Team A ownership:', result.modifiedCount > 0 ? 'SUCCESS' : 'NO CHANGES');
      
      // Also ensure the team leader is not in the members array (owner is separate)
      await db.collection('teams').updateOne(
        { _id: team._id },
        { 
          $pull: { 
            members: { user_id: teamLeaderId }
          }
        }
      );
      
      // Verify the update
      const updatedTeam = await db.collection('teams').findOne({ _id: team._id });
      console.log('Updated team:', {
        id: updatedTeam._id.toString(),
        name: updatedTeam.name,
        owner_id: updatedTeam.owner_id,
        members: updatedTeam.members
      });
      
      // Check team leader's AI settings
      const ownerSettings = await db.collection('user_settings').findOne({ 
        user_id: teamLeaderId 
      });
      
      if (ownerSettings?.ai_provider_settings) {
        console.log('Team owner has AI settings configured:', {
          provider: ownerSettings.ai_provider_settings.provider,
          model: ownerSettings.ai_provider_settings.model,
          hasApiKey: !!ownerSettings.ai_provider_settings.apiKey
        });
      } else {
        console.log('Team owner does not have AI settings configured');
      }
      
    } else {
      console.log('Team A not found!');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

fixTeamOwnership();