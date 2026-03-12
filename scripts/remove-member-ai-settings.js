const { MongoClient } = require('mongodb');

async function removeTeamMemberAISettings() {
  const uri = process.env.MONGODB_URI;
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('koto');
    
    // The team member user ID
    const teamMemberId = process.env.TARGET_MEMBER_ID;
    
    // Check current settings
    const currentSettings = await db.collection('user_settings').findOne({ 
      user_id: teamMemberId 
    });
    
    if (currentSettings) {
      console.log('Current team member settings:', {
        user_id: currentSettings.user_id,
        hasAiSettings: !!currentSettings.ai_provider_settings,
        provider: currentSettings.ai_provider_settings?.provider,
        hasApiKey: !!currentSettings.ai_provider_settings?.apiKey
      });
      
      // Remove AI provider settings for the team member
      const result = await db.collection('user_settings').updateOne(
        { user_id: teamMemberId },
        { 
          $unset: { 
            ai_provider_settings: ""
          },
          $set: {
            updated_at: new Date()
          }
        }
      );
      
      console.log('Removed team member AI settings:', result.modifiedCount > 0 ? 'SUCCESS' : 'NO CHANGES');
      
      // Verify the update
      const updatedSettings = await db.collection('user_settings').findOne({ 
        user_id: teamMemberId 
      });
      
      console.log('Updated team member settings:', {
        user_id: updatedSettings?.user_id,
        hasAiSettings: !!updatedSettings?.ai_provider_settings,
        message: 'Team member will now use team owner settings'
      });
      
    } else {
      console.log('No settings found for team member');
    }
    
    // Check that team owner still has settings
    const teamOwnerId = process.env.ADMIN_USER_ID;
    const ownerSettings = await db.collection('user_settings').findOne({ 
      user_id: teamOwnerId 
    });
    
    if (ownerSettings?.ai_provider_settings) {
      console.log('\nTeam owner AI settings (will be used by team members):', {
        provider: ownerSettings.ai_provider_settings.provider,
        model: ownerSettings.ai_provider_settings.model,
        hasApiKey: !!ownerSettings.ai_provider_settings.apiKey
      });
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

removeTeamMemberAISettings();