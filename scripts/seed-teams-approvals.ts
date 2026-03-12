import { MongoClient, Db } from 'mongodb';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI is not defined in environment variables');
  process.exit(1);
}

interface Team {
  name: string;
  slug: string;
  description?: string;
  owner_id: string; // User ID of team owner
  members: Array<{
    user_id: string;
    role: 'owner' | 'admin' | 'member';
    joined_at: Date;
  }>;
  created_at: Date;
  updated_at: Date;
}

interface ProjectTeam {
  project_id: string;
  team_id: string;
  permissions: {
    can_read: boolean;
    can_write: boolean;
    can_delete: boolean;
    requires_approval: boolean;
  };
  assigned_at: Date;
}

interface ApprovalRequest {
  type: 'delete_key' | 'update_key' | 'delete_project';
  status: 'pending' | 'approved' | 'rejected';
  entity_type: 'translation_key' | 'project';
  entity_id: string;
  entity_data: Record<string, unknown>; // Store the entity data for reference
  project_id: string;
  team_id: string;
  requested_by: {
    user_id: string;
    user_name: string;
    team_id: string;
  };
  approver: {
    team_id: string;
    team_name: string;
    owner_id: string;
  };
  reason?: string;
  approved_by?: {
    user_id: string;
    user_name: string;
    approved_at: Date;
  };
  rejected_by?: {
    user_id: string;
    user_name: string;
    rejected_at: Date;
    reason?: string;
  };
  created_at: Date;
  updated_at: Date;
  expires_at: Date; // Auto-expire after certain time
}

async function createIndexes(db: Db) {
  console.log('📇 Creating indexes...');

  // Teams collection indexes
  await db.collection('teams').createIndexes([
    { key: { slug: 1 }, unique: true },
    { key: { owner_id: 1 } },
    { key: { 'members.user_id': 1 } },
    { key: { created_at: -1 } }
  ]);

  // Project-Team relationships
  await db.collection('project_teams').createIndexes([
    { key: { project_id: 1, team_id: 1 }, unique: true },
    { key: { project_id: 1 } },
    { key: { team_id: 1 } },
    { key: { assigned_at: -1 } }
  ]);

  // Approval requests
  await db.collection('approval_requests').createIndexes([
    { key: { status: 1, 'approver.team_id': 1 } },
    { key: { 'requested_by.user_id': 1, status: 1 } },
    { key: { project_id: 1, status: 1 } },
    { key: { entity_type: 1, entity_id: 1 } },
    { key: { created_at: -1 } },
    { key: { expires_at: 1 } }
  ]);

  console.log('✅ Indexes created successfully');
}

async function seedSampleData(db: Db) {
  console.log('🌱 Seeding sample teams and approvals...');

  // Sample team data
  const teams: Team[] = [
    {
      name: 'Frontend Team',
      slug: 'frontend-team',
      description: 'Responsible for UI/UX and frontend development',
      owner_id: 'user-1', // This should be a real user ID from your auth system
      members: [
        {
          user_id: 'user-1',
          role: 'owner',
          joined_at: new Date()
        },
        {
          user_id: 'user-2',
          role: 'admin',
          joined_at: new Date()
        },
        {
          user_id: 'user-3',
          role: 'member',
          joined_at: new Date()
        }
      ],
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      name: 'Backend Team',
      slug: 'backend-team',
      description: 'Responsible for API and backend services',
      owner_id: 'user-4',
      members: [
        {
          user_id: 'user-4',
          role: 'owner',
          joined_at: new Date()
        },
        {
          user_id: 'user-5',
          role: 'member',
          joined_at: new Date()
        }
      ],
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      name: 'Localization Team',
      slug: 'localization-team',
      description: 'Handles all translation and localization tasks',
      owner_id: 'user-6',
      members: [
        {
          user_id: 'user-6',
          role: 'owner',
          joined_at: new Date()
        },
        {
          user_id: 'user-7',
          role: 'admin',
          joined_at: new Date()
        }
      ],
      created_at: new Date(),
      updated_at: new Date()
    }
  ];

  // Clear existing data
  await db.collection('teams').deleteMany({});
  await db.collection('project_teams').deleteMany({});
  await db.collection('approval_requests').deleteMany({});

  // Insert teams
  const insertedTeams = await db.collection('teams').insertMany(teams);
  console.log(`✅ Inserted ${insertedTeams.insertedCount} teams`);

  // Get an existing project to link teams to
  const existingProject = await db.collection('projects').findOne({});
  
  if (existingProject) {
    // Create project-team relationships
    const projectTeams: ProjectTeam[] = [
      {
        project_id: existingProject._id.toString(),
        team_id: Object.values(insertedTeams.insertedIds)[0].toString(),
        permissions: {
          can_read: true,
          can_write: true,
          can_delete: true,
          requires_approval: true
        },
        assigned_at: new Date()
      },
      {
        project_id: existingProject._id.toString(),
        team_id: Object.values(insertedTeams.insertedIds)[1].toString(),
        permissions: {
          can_read: true,
          can_write: true,
          can_delete: false,
          requires_approval: true
        },
        assigned_at: new Date()
      }
    ];

    const insertedProjectTeams = await db.collection('project_teams').insertMany(projectTeams);
    console.log(`✅ Linked ${insertedProjectTeams.insertedCount} teams to project`);

    // Create a sample approval request
    const sampleApproval: ApprovalRequest = {
      type: 'delete_key',
      status: 'pending',
      entity_type: 'translation_key',
      entity_id: 'sample-key-id',
      entity_data: {
        key: 'auth.login.submit',
        namespace: 'auth',
        description: 'Login submit button text'
      },
      project_id: existingProject._id.toString(),
      team_id: Object.values(insertedTeams.insertedIds)[0].toString(),
      requested_by: {
        user_id: 'user-3',
        user_name: 'John Doe',
        team_id: Object.values(insertedTeams.insertedIds)[0].toString()
      },
      approver: {
        team_id: Object.values(insertedTeams.insertedIds)[0].toString(),
        team_name: 'Frontend Team',
        owner_id: 'user-1'
      },
      reason: 'This key is no longer used in the application',
      created_at: new Date(),
      updated_at: new Date(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Expires in 7 days
    };

    await db.collection('approval_requests').insertOne(sampleApproval);
    console.log('✅ Created sample approval request');
  }
}

async function updateProjectsSchema(db: Db) {
  console.log('📝 Updating projects schema to include team assignments...');
  
  // Add teams field to existing projects
  await db.collection('projects').updateMany(
    { teams: { $exists: false } },
    { 
      $set: { 
        teams: [],
        approval_settings: {
          require_approval_for_delete: true,
          require_approval_for_major_changes: false,
          auto_approve_after_days: 7
        }
      } 
    }
  );
  
  console.log('✅ Updated projects schema');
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

    // Update projects schema
    await updateProjectsSchema(db);

    // Seed sample data
    await seedSampleData(db);

    console.log('\n✨ Team and approval system setup completed successfully!');
    console.log('\n📋 Collections created:');
    console.log('  - teams: Store team information and members');
    console.log('  - project_teams: Link teams to projects with permissions');
    console.log('  - approval_requests: Track approval requests for actions');
    console.log('\n🔐 Approval workflow:');
    console.log('  1. User requests deletion of a translation key');
    console.log('  2. System creates an approval request for their team owner');
    console.log('  3. Team owner can approve or reject the request');
    console.log('  4. Only approved requests result in actual deletion');

  } catch (error) {
    console.error('❌ Error setting up team and approval system:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

main();