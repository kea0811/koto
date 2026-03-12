import { Db, ObjectId } from 'mongodb';
import { NotificationService } from './services/notification.service';

interface ChangelogEntry {
  action: 'add_key' | 'update_translation' | 'delete_key';
  entity_type: 'translation_key' | 'translation';
  key?: string;
  namespace?: string;
  language?: string;
  old_value?: string;
  new_value?: string;
  changed_by: {
    user_id: string;
    user_name: string;
  };
  approved_by: {
    user_id: string;
    user_name: string;
  };
  timestamp: Date;
}

export async function createNewVersion(
  db: Db,
  projectId: string,
  changelogEntry: ChangelogEntry,
  teamInfo: { team_id: string; team_name: string },
  approverInfo: { user_id: string; user_name: string }
) {
  // Get version config
  const config = await db.collection('project_version_configs').findOne({
    project_id: projectId
  });

  if (!config || !config.auto_version_on_approval) {
    // Manual versioning or versioning disabled
    return null;
  }

  // Get current version
  const currentVersion = await db.collection('project_versions').findOne({
    project_id: projectId,
    is_current: true
  });

  // Calculate new version number
  const newVersionNumber = incrementVersion(
    currentVersion?.version_number || '1.0.0',
    config.version_strategy
  );

  // Get all current translation keys for snapshot
  const currentKeys = await db
    .collection('translation_keys')
    .find({ project_id: projectId })
    .toArray();

  // Get enabled languages
  const languages = await db
    .collection('languages')
    .find({ enabled: true })
    .project({ code: 1 })
    .toArray();

  // Create new version
  const newVersion = {
    project_id: projectId,
    version_number: newVersionNumber,
    version_type: getVersionType(config.version_strategy),
    created_by: {
      user_id: approverInfo.user_id,
      user_name: approverInfo.user_name,
      team_id: teamInfo.team_id,
      team_name: teamInfo.team_name
    },
    created_at: new Date(),
    changelog: currentVersion?.changelog ? 
      [...currentVersion.changelog, changelogEntry] : 
      [changelogEntry],
    snapshot: {
      keys: currentKeys.map(k => ({
        key: k.key,
        namespace: k.namespace,
        translations: k.translations || {}
      })),
      total_keys: currentKeys.length,
      languages: languages.map(l => l.code),
      timestamp: new Date()
    },
    is_current: true
  };

  // Mark previous version as not current
  if (currentVersion) {
    await db.collection('project_versions').updateOne(
      { _id: currentVersion._id },
      { $set: { is_current: false } }
    );
  }

  // Insert new version
  const result = await db.collection('project_versions').insertOne(newVersion);

  // Update config with new current version
  await db.collection('project_version_configs').updateOne(
    { project_id: projectId },
    { 
      $set: { 
        current_version: newVersionNumber,
        updated_at: new Date()
      }
    }
  );

  // Send notification using the unified notification service
  if (config.slack_notifications_enabled) {
    try {
      // Get project name for notification
      const project = await db.collection('projects').findOne({ _id: new ObjectId(projectId) });
      const projectName = project?.name || 'Unknown Project';
      
      await NotificationService.notifyVersionCreated(
        projectId,
        projectName,
        newVersionNumber,
        getVersionType(config.version_strategy),
        changelogEntry,
        approverInfo
      );
    } catch (error) {
      console.error('Error sending version creation notification:', error);
    }
  }

  return {
    version_id: result.insertedId,
    version_number: newVersionNumber
  };
}

function incrementVersion(currentVersion: string, strategy: string): string {
  const [major, minor, patch] = currentVersion.split('.').map(Number);
  
  switch (strategy) {
    case 'auto-patch':
      return `${major}.${minor}.${patch + 1}`;
    case 'auto-minor':
      return `${major}.${minor + 1}.0`;
    default:
      // Manual or fallback to patch
      return `${major}.${minor}.${patch + 1}`;
  }
}

function getVersionType(strategy: string): 'major' | 'minor' | 'patch' {
  switch (strategy) {
    case 'auto-minor':
      return 'minor';
    case 'auto-patch':
    default:
      return 'patch';
  }
}


export async function revertToVersion(
  db: Db,
  projectId: string,
  targetVersionNumber: string,
  revertedBy: { user_id: string; user_name: string; team_id: string; team_name: string }
) {
  // Get the target version
  const targetVersion = await db.collection('project_versions').findOne({
    project_id: projectId,
    version_number: targetVersionNumber
  });

  if (!targetVersion) {
    throw new Error('Target version not found');
  }

  // Get current version for comparison
  const currentVersion = await db.collection('project_versions').findOne({
    project_id: projectId,
    is_current: true
  });

  // Create a new version that's a revert
  const currentVersionNumber = currentVersion?.version_number || '1.0.0';
  const [major, minor, patch] = currentVersionNumber.split('.').map(Number);
  const revertVersionNumber = `${major}.${minor}.${patch + 1}`;

  // Restore all translation keys from the target version snapshot
  const snapshotKeys = targetVersion.snapshot?.keys || targetVersion.snapshot?.translations || [];
  for (const snapshotKey of snapshotKeys) {
    await db.collection('translation_keys').replaceOne(
      {
        project_id: projectId,
        key: snapshotKey.key,
        namespace: snapshotKey.namespace
      },
      {
        project_id: projectId,
        key: snapshotKey.key,
        namespace: snapshotKey.namespace,
        translations: snapshotKey.translations,
        updated_at: new Date()
      },
      { upsert: true }
    );
  }

  // Delete keys that don't exist in target version
  const targetKeys = snapshotKeys.map(k => `${k.namespace || 'default'}.${k.key}`);
  if (targetKeys.length > 0) {
    await db.collection('translation_keys').deleteMany({
      project_id: projectId,
      $expr: {
        $not: {
          $in: [
            { $concat: ['$namespace', '.', '$key'] },
            targetKeys
          ]
        }
      }
    });
  }

  // Create revert version record
  const revertVersion = {
    project_id: projectId,
    version_number: revertVersionNumber,
    version_type: 'patch' as const,
    created_by: revertedBy,
    created_at: new Date(),
    changelog: [{
      action: 'revert' as any,
      entity_type: 'project' as any,
      changed_by: revertedBy,
      approved_by: revertedBy,
      timestamp: new Date(),
      old_value: currentVersionNumber,
      new_value: targetVersionNumber
    }],
    snapshot: targetVersion.snapshot,
    is_current: true,
    reverted_from: currentVersionNumber,
    reverted_to: targetVersionNumber
  };

  // Mark current version as not current
  if (currentVersion) {
    await db.collection('project_versions').updateOne(
      { _id: currentVersion._id },
      { $set: { is_current: false } }
    );
  }

  // Insert revert version
  await db.collection('project_versions').insertOne(revertVersion);

  // Update config
  await db.collection('project_version_configs').updateOne(
    { project_id: projectId },
    { 
      $set: { 
        current_version: revertVersionNumber,
        updated_at: new Date()
      }
    }
  );

  // Send notification using the unified notification service
  const config = await db.collection('project_version_configs').findOne({
    project_id: projectId
  });

  if (config?.slack_notifications_enabled) {
    try {
      // Get project name for notification
      const project = await db.collection('projects').findOne({ _id: new ObjectId(projectId) });
      const projectName = project?.name || 'Unknown Project';
      
      await NotificationService.notifyVersionReverted(
        projectId,
        projectName,
        revertVersionNumber,
        targetVersionNumber,
        revertedBy
      );
    } catch (error) {
      console.error('Error sending version revert notification:', error);
    }
  }

  return revertVersionNumber;
}

