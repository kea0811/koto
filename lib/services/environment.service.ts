import { Environment, IEnvironment } from '@/lib/models/Environment';
import { EnvironmentVersion, IEnvironmentVersion } from '@/lib/models/EnvironmentVersion';
import { Translation } from '@/lib/models/Translation';
import { Key } from '@/lib/models/Key';
import connectDB from '@/lib/db';

export interface EnvironmentWithVersion extends IEnvironment {
  latestVersion?: IEnvironmentVersion;
}

export interface PromotionRequest {
  fromEnvironmentId: string;
  toEnvironmentId: string;
  userId: string;
  changelog?: string;
}

export class EnvironmentService {
  static async createEnvironment(data: {
    projectId: string;
    name: string;
    type?: 'development' | 'test' | 'staging' | 'production' | 'custom';
    description?: string;
    color?: string;
    order?: number;
    createdBy: string;
  }): Promise<IEnvironment> {
    await connectDB();

    const slug = data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const environment = await Environment.create({
      ...data,
      slug,
      type: data.type || 'custom',
      version: '0.0.1',
      isActive: true,
    });

    await EnvironmentVersion.create({
      projectId: data.projectId,
      environmentId: environment._id.toString(),
      version: '0.0.1',
      createdBy: data.createdBy,
    });

    return environment;
  }

  static async getEnvironmentsByProject(projectId: string): Promise<EnvironmentWithVersion[]> {
    await connectDB();

    const environments = await Environment.find({ projectId, isActive: true })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const environmentsWithVersions = await Promise.all(
      environments.map(async (env) => {
        const latestVersion = await EnvironmentVersion.findOne({
          environmentId: env._id.toString(),
        })
          .sort({ createdAt: -1 })
          .lean();

        return {
          ...env,
          latestVersion,
        } as EnvironmentWithVersion;
      })
    );

    return environmentsWithVersions;
  }

  static async getEnvironment(environmentId: string): Promise<IEnvironment | null> {
    await connectDB();
    return Environment.findById(environmentId);
  }

  static async updateEnvironment(
    environmentId: string,
    data: Partial<{
      name: string;
      description: string;
      color: string;
      order: number;
      isActive: boolean;
    }>
  ): Promise<IEnvironment | null> {
    await connectDB();

    if (data.name) {
      data['slug'] = data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    }

    return Environment.findByIdAndUpdate(environmentId, data, { new: true });
  }

  static async deleteEnvironment(environmentId: string): Promise<void> {
    await connectDB();
    await Environment.findByIdAndUpdate(environmentId, { isActive: false });
  }

  static async promoteVersion(request: PromotionRequest): Promise<IEnvironmentVersion> {
    await connectDB();

    const fromEnvironment = await Environment.findById(request.fromEnvironmentId);
    const toEnvironment = await Environment.findById(request.toEnvironmentId);

    if (!fromEnvironment || !toEnvironment) {
      throw new Error('Environment not found');
    }

    const translations = await Translation.find({ projectId: fromEnvironment.projectId }).lean();
    const keys = await Key.find({ projectId: fromEnvironment.projectId }).lean();

    const currentVersion = toEnvironment.version;
    const versionParts = currentVersion.split('.');
    const newPatchVersion = parseInt(versionParts[2]) + 1;
    const newVersion = `${versionParts[0]}.${versionParts[1]}.${newPatchVersion}`;

    const versionRecord = await EnvironmentVersion.create({
      projectId: toEnvironment.projectId,
      environmentId: toEnvironment._id.toString(),
      version: newVersion,
      previousVersion: currentVersion,
      changelog: request.changelog,
      promotedFrom: request.fromEnvironmentId,
      promotedAt: new Date(),
      promotedBy: request.userId,
      translationsSnapshot: translations,
      keysSnapshot: keys,
      createdBy: request.userId,
    });

    await Environment.findByIdAndUpdate(toEnvironment._id, {
      version: newVersion,
      previousVersion: currentVersion,
      deployedAt: new Date(),
      deployedBy: request.userId,
    });

    return versionRecord;
  }

  static async getVersionHistory(
    environmentId: string,
    limit: number = 10
  ): Promise<IEnvironmentVersion[]> {
    await connectDB();

    return EnvironmentVersion.find({ environmentId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  static async revertToVersion(
    environmentId: string,
    versionId: string,
    userId: string
  ): Promise<IEnvironment | null> {
    await connectDB();

    const version = await EnvironmentVersion.findById(versionId);
    if (!version) {
      throw new Error('Version not found');
    }

    const environment = await Environment.findById(environmentId);
    if (!environment) {
      throw new Error('Environment not found');
    }

    const currentVersion = environment.version;
    const versionParts = currentVersion.split('.');
    const newPatchVersion = parseInt(versionParts[2]) + 1;
    const newVersion = `${versionParts[0]}.${versionParts[1]}.${newPatchVersion}`;

    await EnvironmentVersion.create({
      projectId: environment.projectId,
      environmentId: environment._id.toString(),
      version: newVersion,
      previousVersion: currentVersion,
      changelog: `Reverted to version ${version.version}`,
      translationsSnapshot: version.translationsSnapshot,
      keysSnapshot: version.keysSnapshot,
      createdBy: userId,
    });

    return Environment.findByIdAndUpdate(
      environmentId,
      {
        version: newVersion,
        previousVersion: currentVersion,
        deployedAt: new Date(),
        deployedBy: userId,
      },
      { new: true }
    );
  }

  static async createDefaultEnvironments(projectId: string, userId: string): Promise<void> {
    await connectDB();

    const defaultEnvironments = [
      { name: 'Development', type: 'development' as const, color: '#10b981', order: 1 },
      { name: 'Test', type: 'test' as const, color: '#f59e0b', order: 2 },
      { name: 'Staging', type: 'staging' as const, color: '#8b5cf6', order: 3 },
      { name: 'Production', type: 'production' as const, color: '#ef4444', order: 4 },
    ];

    for (const env of defaultEnvironments) {
      await this.createEnvironment({
        projectId,
        name: env.name,
        type: env.type,
        color: env.color,
        order: env.order,
        createdBy: userId,
      });
    }
  }
}