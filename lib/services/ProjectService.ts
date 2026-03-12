import { BaseService } from './BaseService';
import { Project, ProjectMember, APIResponse } from '@/lib/types';
import { createClient } from '@/lib/supabase/server';
import { AuthorizationError, ConflictError, NotFoundError } from '@/lib/types';

interface ProjectStats {
  translationCount: number;
  keyCount: number;
  memberCount: number;
  languageCount: number;
  completionRate: number;
}

export class ProjectService extends BaseService<Project> {
  protected collection = 'projects';
  
  /**
   * Create a new project
   */
  async createProject(
    data: Partial<Project>,
    userId: string
  ): Promise<APIResponse<Project>> {
    try {
      const supabase = await createClient();
      
      // Generate slug from name if not provided
      const slug = data.slug || this.generateSlug(data.name || '');
      
      // Check if slug is unique
      const existing = await this.findBySlug(slug);
      if (existing.success && existing.data) {
        throw new ConflictError('Project slug already exists');
      }
      
      // Create project with owner
      const projectData = {
        ...data,
        slug,
        members: [{
          userId,
          role: 'owner',
          permissions: ['*'],
          joinedAt: new Date(),
        }],
        createdBy: userId,
        createdAt: new Date(),
      };
      
      return this.create(projectData);
    } catch (error) {
      console.error('Error creating project:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create project',
      };
    }
  }
  
  /**
   * Get projects for a user
   */
  async getUserProjects(userId: string): Promise<APIResponse<Project[]>> {
    try {
      const supabase = await createClient();
      
      const { data, error } = await supabase
        .from(this.collection)
        .select('*')
        .contains('members', [{ userId }])
        .order('updatedAt', { ascending: false });
      
      if (error) throw error;
      
      return {
        success: true,
        data: data as Project[],
      };
    } catch (error) {
      console.error('Error getting user projects:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get projects',
      };
    }
  }
  
  /**
   * Get project by slug
   */
  async findBySlug(slug: string): Promise<APIResponse<Project>> {
    try {
      const supabase = await createClient();
      
      const { data, error } = await supabase
        .from(this.collection)
        .select('*')
        .eq('slug', slug)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          return { success: false, error: 'Project not found' };
        }
        throw error;
      }
      
      return {
        success: true,
        data: data as Project,
      };
    } catch (error) {
      console.error('Error finding project by slug:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to find project',
      };
    }
  }
  
  /**
   * Add member to project
   */
  async addMember(
    projectId: string,
    member: Omit<ProjectMember, 'joinedAt'>,
    requesterId: string
  ): Promise<APIResponse<void>> {
    try {
      // Check requester permissions
      const hasPermission = await this.checkPermission(projectId, requesterId, 'members.add');
      if (!hasPermission) {
        throw new AuthorizationError('You do not have permission to add members');
      }
      
      const supabase = await createClient();
      
      // Get current project
      const project = await this.findById(projectId);
      if (!project.success || !project.data) {
        throw new NotFoundError('Project');
      }
      
      // Check if member already exists
      const existingMember = project.data.members.find(m => m.userId === member.userId);
      if (existingMember) {
        throw new ConflictError('User is already a member of this project');
      }
      
      // Add new member
      const updatedMembers = [
        ...project.data.members,
        {
          ...member,
          joinedAt: new Date(),
        },
      ];
      
      const { error } = await supabase
        .from(this.collection)
        .update({ members: updatedMembers })
        .eq('id', projectId);
      
      if (error) throw error;
      
      return {
        success: true,
        message: 'Member added successfully',
      };
    } catch (error) {
      console.error('Error adding member:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add member',
      };
    }
  }
  
  /**
   * Remove member from project
   */
  async removeMember(
    projectId: string,
    userId: string,
    requesterId: string
  ): Promise<APIResponse<void>> {
    try {
      // Check requester permissions
      const hasPermission = await this.checkPermission(projectId, requesterId, 'members.remove');
      if (!hasPermission) {
        throw new AuthorizationError('You do not have permission to remove members');
      }
      
      const supabase = await createClient();
      
      // Get current project
      const project = await this.findById(projectId);
      if (!project.success || !project.data) {
        throw new NotFoundError('Project');
      }
      
      // Cannot remove owner
      const member = project.data.members.find(m => m.userId === userId);
      if (member?.role === 'owner') {
        throw new ConflictError('Cannot remove project owner');
      }
      
      // Remove member
      const updatedMembers = project.data.members.filter(m => m.userId !== userId);
      
      const { error } = await supabase
        .from(this.collection)
        .update({ members: updatedMembers })
        .eq('id', projectId);
      
      if (error) throw error;
      
      return {
        success: true,
        message: 'Member removed successfully',
      };
    } catch (error) {
      console.error('Error removing member:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove member',
      };
    }
  }
  
  /**
   * Update member role
   */
  async updateMemberRole(
    projectId: string,
    userId: string,
    role: ProjectMember['role'],
    requesterId: string
  ): Promise<APIResponse<void>> {
    try {
      // Check requester permissions
      const hasPermission = await this.checkPermission(projectId, requesterId, 'members.update');
      if (!hasPermission) {
        throw new AuthorizationError('You do not have permission to update member roles');
      }
      
      const supabase = await createClient();
      
      // Get current project
      const project = await this.findById(projectId);
      if (!project.success || !project.data) {
        throw new NotFoundError('Project');
      }
      
      // Update member role
      const updatedMembers = project.data.members.map(m => {
        if (m.userId === userId) {
          return { ...m, role, permissions: this.getRolePermissions(role) };
        }
        return m;
      });
      
      const { error } = await supabase
        .from(this.collection)
        .update({ members: updatedMembers })
        .eq('id', projectId);
      
      if (error) throw error;
      
      return {
        success: true,
        message: 'Member role updated successfully',
      };
    } catch (error) {
      console.error('Error updating member role:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update member role',
      };
    }
  }
  
  /**
   * Check if user has permission in project
   */
  async checkPermission(
    projectId: string,
    userId: string,
    permission: string
  ): Promise<boolean> {
    try {
      const project = await this.findById(projectId);
      if (!project.success || !project.data) {
        return false;
      }
      
      const member = project.data.members.find(m => m.userId === userId);
      if (!member) {
        return false;
      }
      
      // Owner has all permissions
      if (member.role === 'owner' || member.permissions.includes('*')) {
        return true;
      }
      
      // Check specific permission
      return member.permissions.includes(permission);
    } catch (error) {
      console.error('Error checking permission:', error);
      return false;
    }
  }
  
  /**
   * Get role permissions
   */
  private getRolePermissions(role: ProjectMember['role']): string[] {
    const permissions: Record<ProjectMember['role'], string[]> = {
      owner: ['*'],
      admin: [
        'translations.*',
        'members.add',
        'members.remove',
        'members.update',
        'settings.*',
        'export.*',
        'import.*',
      ],
      translator: [
        'translations.read',
        'translations.create',
        'translations.update',
        'comments.*',
      ],
      reviewer: [
        'translations.read',
        'translations.review',
        'translations.approve',
        'comments.*',
      ],
      viewer: [
        'translations.read',
        'comments.read',
      ],
    };
    
    return permissions[role] || [];
  }
  
  /**
   * Generate slug from name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);
  }
  
  /**
   * Get project statistics
   */
  async getProjectStats(projectId: string): Promise<APIResponse<ProjectStats>> {
    try {
      const supabase = await createClient();
      
      // Get translation count
      const { count: translationCount } = await supabase
        .from('translations')
        .select('id', { count: 'exact', head: true })
        .eq('projectId', projectId);
      
      // Get key count
      const { count: keyCount } = await supabase
        .from('keys')
        .select('id', { count: 'exact', head: true })
        .eq('projectId', projectId);
      
      // Get activity count (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { count: activityCount } = await supabase
        .from('activities')
        .select('id', { count: 'exact', head: true })
        .eq('projectId', projectId)
        .gte('createdAt', thirtyDaysAgo.toISOString());
      
      return {
        success: true,
        data: {
          translations: translationCount || 0,
          keys: keyCount || 0,
          recentActivity: activityCount || 0,
        },
      };
    } catch (error) {
      console.error('Error getting project stats:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get statistics',
      };
    }
  }
}

// Export singleton instance
export const projectService = new ProjectService();