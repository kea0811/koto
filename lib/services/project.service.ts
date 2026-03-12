/**
 * Business logic service for Projects
 * Handles all project-related operations
 */

import ProjectRepository from '@/lib/repositories/ProjectRepository';
import {
  CreateProjectDTO,
  UpdateProjectDTO,
  ProjectFilterDTO,
  ProjectResponseDTO,
  ProjectListResponseDTO,
  toProjectResponse,
  toProjectListResponse,
  parseCreateProjectDTO,
  parseUpdateProjectDTO,
  parseProjectFilterDTO
} from '@/lib/dto/project.dto';
import { createClient } from '@/lib/supabase/server';
import { EnvironmentService } from './environment.service';

export class ProjectService {
  /**
   * Get all projects for the current user
   */
  static async getUserProjects(filters: Partial<ProjectFilterDTO> = {}): Promise<ProjectListResponseDTO> {
    // Get current user from Supabase
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Parse and validate filters
    const validatedFilters = parseProjectFilterDTO({
      ...filters,
      userId: user.id
    });

    // Get projects from repository
    const { projects, total } = await ProjectRepository.findByUser(
      user.id,
      validatedFilters
    );

    // Map to response DTOs
    return toProjectListResponse(
      projects,
      validatedFilters.page,
      validatedFilters.limit,
      total
    );
  }

  /**
   * Get a single project by ID or slug
   */
  static async getProject(idOrSlug: string): Promise<ProjectResponseDTO> {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Determine if it's an ID or slug
    const isId = /^[0-9a-fA-F]{24}$/.test(idOrSlug);
    
    const project = isId 
      ? await ProjectRepository.findById(idOrSlug, user?.id)
      : await ProjectRepository.findBySlug(idOrSlug, user?.id);

    return toProjectResponse(project);
  }

  /**
   * Create a new project
   */
  static async createProject(data: unknown): Promise<ProjectResponseDTO> {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Validate input
    const validatedData = parseCreateProjectDTO(data);

    // Create project
    const project = await ProjectRepository.create(validatedData, user.id);

    // Create default environments for the project
    try {
      await EnvironmentService.createDefaultEnvironments(project._id.toString(), user.id);
    } catch (error) {
      console.error('Failed to create default environments:', error);
      // Don't fail project creation if environments fail
    }

    // Log activity
    await this.logActivity(project._id.toString(), 'project_created', user.id, {
      projectName: project.name
    });

    return toProjectResponse(project);
  }

  /**
   * Update a project
   */
  static async updateProject(projectId: string, data: unknown): Promise<ProjectResponseDTO> {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Validate input
    const validatedData = parseUpdateProjectDTO(data);

    // Update project
    const project = await ProjectRepository.update(projectId, validatedData, user.id);

    // Log activity
    await this.logActivity(projectId, 'project_updated', user.id, {
      changes: Object.keys(validatedData)
    });

    return toProjectResponse(project);
  }

  /**
   * Delete a project
   */
  static async deleteProject(projectId: string): Promise<{ success: boolean }> {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Delete project
    const result = await ProjectRepository.delete(projectId, user.id);

    // Log activity
    await this.logActivity(projectId, 'project_deleted', user.id);

    return result;
  }

  /**
   * Add a member to a project
   */
  static async addMember(
    projectId: string,
    memberId: string,
    role: 'admin' | 'translator' | 'viewer'
  ): Promise<ProjectResponseDTO> {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Add member
    const project = await ProjectRepository.addMember(projectId, memberId, role, user.id);

    // Log activity
    await this.logActivity(projectId, 'member_added', user.id, {
      memberId,
      role
    });

    // Send notification to new member
    await this.sendNotification(memberId, {
      type: 'project_invitation',
      projectId,
      projectName: project.name,
      invitedBy: user.email
    });

    return toProjectResponse(project);
  }

  /**
   * Remove a member from a project
   */
  static async removeMember(projectId: string, memberId: string): Promise<ProjectResponseDTO> {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Remove member
    const project = await ProjectRepository.removeMember(projectId, memberId, user.id);

    // Log activity
    await this.logActivity(projectId, 'member_removed', user.id, {
      memberId
    });

    return toProjectResponse(project);
  }

  /**
   * Get project statistics
   */
  static async getProjectStats(projectId: string) {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Verify access
    await ProjectRepository.findById(projectId, user?.id);

    // Get stats
    const stats = await ProjectRepository.getStats(projectId);

    // Additional calculations
    const completionPercentage = stats.totalKeys > 0
      ? Math.round((stats.translatedKeys / stats.totalKeys) * 100)
      : 0;

    const approvalRate = stats.totalTranslations > 0
      ? Math.round((stats.approvedTranslations / stats.totalTranslations) * 100)
      : 0;

    return {
      ...stats,
      completionPercentage,
      approvalRate,
      needsReview: stats.totalTranslations - stats.approvedTranslations
    };
  }

  /**
   * Check if user has access to project
   */
  static async checkAccess(
    projectId: string,
    requiredRole?: 'owner' | 'admin' | 'translator' | 'viewer'
  ): Promise<boolean> {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return false;

      const project = await ProjectRepository.findById(projectId, user.id);
      
      if (!requiredRole) return true;

      // Check role hierarchy
      const member = project.members.find((m: { userId: string }) => m.userId === user.id);
      if (!member) return false;

      const roleHierarchy = {
        owner: 4,
        admin: 3,
        translator: 2,
        viewer: 1
      };

      return roleHierarchy[member.role] >= roleHierarchy[requiredRole];
    } catch {
      return false;
    }
  }

  /**
   * Log activity for audit trail
   */
  private static async logActivity(
    projectId: string,
    type: string,
    userId: string,
    metadata?: Record<string, unknown>
  ) {
    // This would typically write to an activity log collection
    // For now, just console log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Activity:', {
        projectId,
        type,
        userId,
        metadata,
        timestamp: new Date()
      });
    }
  }

  /**
   * Send notification to user
   */
  private static async sendNotification(userId: string, notification: Record<string, unknown>) {
    // This would typically send a notification via email or push
    // For now, just console log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Notification:', {
        userId,
        ...notification,
        timestamp: new Date()
      });
    }
  }

  /**
   * Export project data
   */
  static async exportProject(projectId: string, format: 'json' | 'csv' | 'yaml') {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Verify access
    const project = await ProjectRepository.findById(projectId, user?.id);

    // Get all translations for project
    // This would fetch from translations repository
    const translations = {}; // Placeholder

    // Format data based on requested format
    switch (format) {
      case 'json':
        return JSON.stringify({ project: project.name, translations }, null, 2);
      case 'csv':
        // Convert to CSV format
        return this.convertToCSV(translations);
      case 'yaml':
        // Convert to YAML format
        return this.convertToYAML(translations);
      default:
        throw new Error('Unsupported export format');
    }
  }

  /**
   * Import translations to project
   */
  static async importTranslations(
    projectId: string,
    data: string,
    format: 'json' | 'csv' | 'yaml',
    options: { overwrite?: boolean; autoApprove?: boolean } = {}
  ) {
    // Get current user
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Verify access (need at least translator role)
    const hasAccess = await this.checkAccess(projectId, 'translator');
    if (!hasAccess) {
      throw new Error('Insufficient permissions');
    }

    // Parse imported data based on format
    let translations: Record<string, unknown>;
    switch (format) {
      case 'json':
        translations = JSON.parse(data);
        break;
      case 'csv':
        translations = this.parseCSV(data);
        break;
      case 'yaml':
        translations = this.parseYAML(data);
        break;
      default:
        throw new Error('Unsupported import format');
    }

    // Process and save translations
    // This would typically batch insert into translations collection
    const imported = 0; // Placeholder

    // Log activity
    await this.logActivity(projectId, 'translations_imported', user.id, {
      count: imported,
      format,
      options
    });

    return {
      success: true,
      imported,
      skipped: 0,
      errors: []
    };
  }

  // Helper methods for format conversion
  private static convertToCSV(data: Record<string, unknown>): string {
    // Implementation for CSV conversion
    return '';
  }

  private static convertToYAML(data: Record<string, unknown>): string {
    // Implementation for YAML conversion
    return '';
  }

  private static parseCSV(data: string): Record<string, unknown> {
    // Implementation for CSV parsing
    return {};
  }

  private static parseYAML(data: string): Record<string, unknown> {
    // Implementation for YAML parsing
    return {};
  }
}

export default ProjectService;