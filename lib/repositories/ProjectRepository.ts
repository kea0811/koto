/**
 * Repository layer for Project data access
 * Handles all database operations for projects
 */

import { connectToDatabase } from '@/lib/mongodb';
import Project from '@/models/Project';
import { Types } from 'mongoose';
import { 
  CreateProjectDTO, 
  UpdateProjectDTO, 
  ProjectFilterDTO 
} from '@/lib/dto/project.dto';
import { CacheService } from '@/lib/cache/CacheService';

export class ProjectRepository {
  private cache = CacheService.getInstance();

  /**
   * Find all projects for a user
   */
  async findByUser(userId: string, filters: ProjectFilterDTO) {
    await connectToDatabase();
    
    const cacheKey = `projects:user:${userId}:${JSON.stringify(filters)}`;
    
    return this.cache.get(cacheKey, async () => {
      const query: Record<string, unknown> = {
        $or: [
          { owner: userId },
          { 'members.userId': userId }
        ]
      };

      // Apply filters
      if (filters.status && filters.status !== 'all') {
        query.status = filters.status;
      }

      if (filters.search) {
        query.$and = [
          query.$or ? { $or: query.$or } : {},
          {
            $or: [
              { name: { $regex: filters.search, $options: 'i' } },
              { description: { $regex: filters.search, $options: 'i' } }
            ]
          }
        ];
        delete query.$or;
      }

      if (filters.language) {
        query.targetLanguages = filters.language;
      }

      const skip = (filters.page - 1) * filters.limit;
      const sort: Record<string, unknown> = { [filters.sortBy]: filters.sortOrder === 'asc' ? 1 : -1 };

      const [projects, total] = await Promise.all([
        Project.find(query)
          .populate('owner', 'name email avatar')
          .populate('members.user', 'name email')
          .sort(sort)
          .skip(skip)
          .limit(filters.limit)
          .lean(),
        Project.countDocuments(query)
      ]);

      return { projects, total };
    }, 60); // Cache for 60 seconds
  }

  /**
   * Find a single project by ID
   */
  async findById(projectId: string, userId?: string) {
    await connectToDatabase();
    
    const cacheKey = `project:${projectId}`;
    
    return this.cache.get(cacheKey, async () => {
      const query: Record<string, unknown> = { _id: new Types.ObjectId(projectId) };
      
      // If userId provided, check access
      if (userId) {
        query.$or = [
          { owner: userId },
          { 'members.userId': userId },
          { isPublic: true }
        ];
      }

      const project = await Project.findOne(query)
        .populate('owner', 'name email avatar')
        .populate('members.user', 'name email role')
        .lean();

      if (!project) {
        throw new Error('Project not found or access denied');
      }

      return project;
    }, 120); // Cache for 2 minutes
  }

  /**
   * Find project by slug
   */
  async findBySlug(slug: string, userId?: string) {
    await connectToDatabase();
    
    const cacheKey = `project:slug:${slug}`;
    
    return this.cache.get(cacheKey, async () => {
      const query: Record<string, unknown> = { slug };
      
      if (userId) {
        query.$or = [
          { owner: userId },
          { 'members.userId': userId },
          { isPublic: true }
        ];
      }

      const project = await Project.findOne(query)
        .populate('owner', 'name email avatar')
        .populate('members.user', 'name email role')
        .lean();

      if (!project) {
        throw new Error('Project not found or access denied');
      }

      return project;
    }, 120);
  }

  /**
   * Create a new project
   */
  async create(data: CreateProjectDTO, userId: string) {
    await connectToDatabase();
    
    // Check if slug already exists
    const existing = await Project.findOne({ slug: data.slug });
    if (existing) {
      throw new Error('Project with this slug already exists');
    }

    const project = new Project({
      ...data,
      owner: userId,
      members: [{
        userId,
        role: 'owner',
        joinedAt: new Date()
      }],
      stats: {
        totalKeys: 0,
        translatedKeys: 0,
        totalTranslations: 0,
        approvedTranslations: 0
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await project.save();
    
    // Invalidate user's project cache
    this.cache.invalidate(`projects:user:${userId}:`);
    
    return project.populate('owner', 'name email avatar');
  }

  /**
   * Update a project
   */
  async update(projectId: string, data: UpdateProjectDTO, userId: string) {
    await connectToDatabase();
    
    // Verify ownership
    const project = await Project.findOne({
      _id: new Types.ObjectId(projectId),
      $or: [
        { owner: userId },
        { 'members.userId': userId, 'members.role': { $in: ['owner', 'admin'] } }
      ]
    });

    if (!project) {
      throw new Error('Project not found or insufficient permissions');
    }

    // Update fields
    Object.assign(project, {
      ...data,
      updatedAt: new Date()
    });

    await project.save();
    
    // Invalidate caches
    this.cache.invalidate(`project:${projectId}`);
    this.cache.invalidate(`project:slug:${project.slug}`);
    this.cache.invalidate(`projects:user:`);
    
    return project.populate('owner', 'name email avatar');
  }

  /**
   * Delete a project (soft delete)
   */
  async delete(projectId: string, userId: string) {
    await connectToDatabase();
    
    const project = await Project.findOne({
      _id: new Types.ObjectId(projectId),
      owner: userId
    });

    if (!project) {
      throw new Error('Project not found or insufficient permissions');
    }

    project.status = 'deleted';
    project.deletedAt = new Date();
    await project.save();
    
    // Invalidate caches
    this.cache.invalidate(`project:${projectId}`);
    this.cache.invalidate(`project:slug:${project.slug}`);
    this.cache.invalidate(`projects:user:${userId}:`);
    
    return { success: true };
  }

  /**
   * Add member to project
   */
  async addMember(projectId: string, memberId: string, role: string, addedBy: string) {
    await connectToDatabase();
    
    const project = await Project.findOne({
      _id: new Types.ObjectId(projectId),
      $or: [
        { owner: addedBy },
        { 'members.userId': addedBy, 'members.role': { $in: ['owner', 'admin'] } }
      ]
    });

    if (!project) {
      throw new Error('Project not found or insufficient permissions');
    }

    // Check if member already exists
    const existingMember = project.members.find(m => m.userId === memberId);
    if (existingMember) {
      throw new Error('User is already a member of this project');
    }

    project.members.push({
      userId: memberId,
      role,
      joinedAt: new Date()
    });

    await project.save();
    
    // Invalidate caches
    this.cache.invalidate(`project:${projectId}`);
    this.cache.invalidate(`projects:user:${memberId}:`);
    
    return project;
  }

  /**
   * Remove member from project
   */
  async removeMember(projectId: string, memberId: string, removedBy: string) {
    await connectToDatabase();
    
    const project = await Project.findOne({
      _id: new Types.ObjectId(projectId),
      owner: removedBy
    });

    if (!project) {
      throw new Error('Project not found or insufficient permissions');
    }

    project.members = project.members.filter(m => m.userId !== memberId);
    await project.save();
    
    // Invalidate caches
    this.cache.invalidate(`project:${projectId}`);
    this.cache.invalidate(`projects:user:${memberId}:`);
    
    return project;
  }

  /**
   * Update project statistics
   */
  async updateStats(projectId: string, stats: Partial<any>) {
    await connectToDatabase();
    
    await Project.findByIdAndUpdate(
      projectId,
      { 
        $set: { 
          stats, 
          lastActivity: new Date(),
          updatedAt: new Date() 
        } 
      }
    );
    
    // Invalidate cache
    this.cache.invalidate(`project:${projectId}`);
  }

  /**
   * Get project statistics
   */
  async getStats(projectId: string) {
    await connectToDatabase();
    
    const cacheKey = `project:stats:${projectId}`;
    
    return this.cache.get(cacheKey, async () => {
      // This would normally aggregate from translations collection
      // For now, return from project stats
      const project = await Project.findById(projectId).select('stats');
      return project?.stats || {
        totalKeys: 0,
        translatedKeys: 0,
        totalTranslations: 0,
        approvedTranslations: 0
      };
    }, 300); // Cache for 5 minutes
  }
}

// Export singleton instance
export default new ProjectRepository();