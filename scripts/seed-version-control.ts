import { MongoClient, Db } from 'mongodb';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI is not defined in environment variables');
  process.exit(1);
}

interface ProjectVersion {
  project_id: string;
  version_number: string; // e.g., "1.0.0", "1.0.1"
  version_type: 'major' | 'minor' | 'patch';
  created_by: {
    user_id: string;
    user_name: string;
    team_id: string;
    team_name: string;
  };
  created_at: Date;
  changelog: ChangelogEntry[];
  snapshot: TranslationSnapshot;
  is_current: boolean;
  reverted_from?: string; // Previous version if this is a revert
}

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

interface TranslationSnapshot {
  keys: Array<{
    key: string;
    namespace: string;
    translations: Record<string, string>;
  }>;
  total_keys: number;
  languages: string[];
  timestamp: Date;
}

interface ProjectVersionConfig {
  project_id: string;
  current_version: string;
  auto_version_on_approval: boolean;
  version_strategy: 'manual' | 'auto-patch' | 'auto-minor';
  slack_notifications_enabled: boolean;
  slack_webhook_url?: string;
  created_at: Date;
  updated_at: Date;
}

async function createIndexes(db: Db) {
  console.log('📇 Creating indexes for version control...');

  // Project versions collection
  await db.collection('project_versions').createIndexes([
    { key: { project_id: 1, version_number: 1 }, unique: true },
    { key: { project_id: 1, is_current: 1 } },
    { key: { created_at: -1 } },
    { key: { 'created_by.team_id': 1 } }
  ]);

  // Version configurations
  await db.collection('project_version_configs').createIndexes([
    { key: { project_id: 1 }, unique: true }
  ]);

  console.log('✅ Version control indexes created successfully');
}

async function seedSampleVersions(db: Db) {
  console.log('🌱 Seeding sample version data...');

  // Get a sample project
  const project = await db.collection('projects').findOne({});
  
  if (!project) {
    console.log('⚠️  No projects found. Please create a project first.');
    return;
  }

  // Create initial version configuration
  const versionConfig: ProjectVersionConfig = {
    project_id: project._id.toString(),
    current_version: '1.0.0',
    auto_version_on_approval: true,
    version_strategy: 'auto-patch',
    slack_notifications_enabled: false,
    created_at: new Date(),
    updated_at: new Date()
  };

  await db.collection('project_version_configs').replaceOne(
    { project_id: project._id.toString() },
    versionConfig,
    { upsert: true }
  );

  // Get current translation keys for snapshot
  const currentKeys = await db
    .collection('translation_keys')
    .find({ project_id: project._id.toString() })
    .toArray();

  // Create initial version (1.0.0)
  const initialVersion: ProjectVersion = {
    project_id: project._id.toString(),
    version_number: '1.0.0',
    version_type: 'major',
    created_by: {
      user_id: 'system',
      user_name: 'System',
      team_id: 'system',
      team_name: 'System'
    },
    created_at: new Date(),
    changelog: [{
      action: 'add_key',
      entity_type: 'translation_key',
      key: 'initial.setup',
      namespace: 'system',
      changed_by: {
        user_id: 'system',
        user_name: 'System'
      },
      approved_by: {
        user_id: 'system',
        user_name: 'System'
      },
      timestamp: new Date()
    }],
    snapshot: {
      keys: currentKeys.map(k => ({
        key: k.key,
        namespace: k.namespace,
        translations: k.translations || {}
      })),
      total_keys: currentKeys.length,
      languages: ['en', 'es', 'fr', 'de'],
      timestamp: new Date()
    },
    is_current: true
  };

  await db.collection('project_versions').replaceOne(
    { project_id: project._id.toString(), version_number: '1.0.0' },
    initialVersion,
    { upsert: true }
  );

  console.log('✅ Created initial version 1.0.0 for project:', project.name);
}

async function updateApprovalSystem(db: Db) {
  console.log('🔄 Updating approval system to include versioning...');

  // Add version tracking fields to approval requests
  await db.collection('approval_requests').updateMany(
    { version_created: { $exists: false } },
    {
      $set: {
        version_created: null,
        version_number: null
      }
    }
  );

  console.log('✅ Updated approval system');
}

async function main() {
  const client = new MongoClient(MONGODB_URI!);

  try {
    console.log('🔌 Connecting to MongoDB...');
    await client.connect();
    console.log('✅ Connected to MongoDB');

    const db = client.db();

    // Create indexes
    await createIndexes(db);

    // Update approval system
    await updateApprovalSystem(db);

    // Seed sample data
    await seedSampleVersions(db);

    console.log('\n✨ Version control system setup completed successfully!');
    console.log('\n📋 New Collections:');
    console.log('  - project_versions: Stores version history with snapshots');
    console.log('  - project_version_configs: Version settings per project');
    
    console.log('\n🔐 Version Control Features:');
    console.log('  1. Automatic versioning on approval (configurable)');
    console.log('  2. Complete changelog for each version');
    console.log('  3. Full snapshot of translations at each version');
    console.log('  4. Version revert capability');
    console.log('  5. Slack notifications for version changes');
    
    console.log('\n📈 Version Strategy Options:');
    console.log('  - manual: Team owner manually creates versions');
    console.log('  - auto-patch: Auto increment patch version (1.0.X)');
    console.log('  - auto-minor: Auto increment minor version (1.X.0)');

  } catch (error) {
    console.error('❌ Error setting up version control:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

main();