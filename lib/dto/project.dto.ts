/**
 * Data Transfer Objects for Project domain
 * These DTOs define the shape of data flowing between layers
 */

import { z } from 'zod';

// ==================== Request DTOs ====================

/**
 * DTO for creating a new project
 */
export const CreateProjectDTO = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).optional(),
  defaultLanguage: z.string().length(2),
  targetLanguages: z.array(z.string().length(2)).min(1).max(50),
  isPublic: z.boolean().default(false),
});

export type CreateProjectDTO = z.infer<typeof CreateProjectDTO>;

/**
 * DTO for updating a project
 */
export const UpdateProjectDTO = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  defaultLanguage: z.string().length(2).optional(),
  targetLanguages: z.array(z.string().length(2)).min(1).max(50).optional(),
  isPublic: z.boolean().optional(),
  status: z.enum(['active', 'archived', 'deleted']).optional(),
});

export type UpdateProjectDTO = z.infer<typeof UpdateProjectDTO>;

/**
 * DTO for project filters/query
 */
export const ProjectFilterDTO = z.object({
  status: z.enum(['active', 'archived', 'all']).optional(),
  search: z.string().optional(),
  language: z.string().optional(),
  userId: z.string().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
  sortBy: z.enum(['name', 'createdAt', 'updatedAt']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type ProjectFilterDTO = z.infer<typeof ProjectFilterDTO>;

// ==================== Response DTOs ====================

/**
 * DTO for project response (client-safe data)
 */
export interface ProjectResponseDTO {
  id: string;
  name: string;
  slug: string;
  description?: string;
  defaultLanguage: string;
  targetLanguages: string[];
  isPublic: boolean;
  status: 'active' | 'archived' | 'deleted';
  owner: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  stats: {
    totalKeys: number;
    translatedKeys: number;
    completionPercentage: number;
    lastActivity?: Date;
  };
  members: Array<{
    id: string;
    name: string;
    role: 'owner' | 'admin' | 'translator' | 'viewer';
  }>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * DTO for project list response
 */
export interface ProjectListResponseDTO {
  projects: ProjectResponseDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * DTO for project statistics
 */
export interface ProjectStatsDTO {
  projectId: string;
  totalKeys: number;
  translatedKeys: number;
  pendingTranslations: number;
  approvedTranslations: number;
  languages: Array<{
    code: string;
    name: string;
    progress: number;
    translatedCount: number;
    totalCount: number;
  }>;
  recentActivity: Array<{
    type: 'key_added' | 'translation_updated' | 'member_joined';
    timestamp: Date;
    user: string;
    details: string;
  }>;
  contributors: Array<{
    id: string;
    name: string;
    contributions: number;
    lastActive: Date;
  }>;
}

// ==================== Mapper Functions ====================

/**
 * Map database model to response DTO
 */
export function toProjectResponse(project: Record<string, unknown>): ProjectResponseDTO {
  return {
    id: project._id?.toString() || project.id,
    name: project.name,
    slug: project.slug,
    description: project.description,
    defaultLanguage: project.defaultLanguage,
    targetLanguages: project.targetLanguages || [],
    isPublic: project.isPublic || false,
    status: project.status || 'active',
    owner: {
      id: project.owner?.id || project.owner,
      name: project.owner?.name || 'Unknown',
      email: project.owner?.email || '',
      avatar: project.owner?.avatar,
    },
    stats: {
      totalKeys: project.stats?.totalKeys || 0,
      translatedKeys: project.stats?.translatedKeys || 0,
      completionPercentage: calculateCompletionPercentage(project),
      lastActivity: project.lastActivity,
    },
    members: project.members?.map((member: Record<string, unknown>) => ({
      id: member.user?.id || member.userId,
      name: member.user?.name || 'Unknown',
      role: member.role || 'viewer',
    })) || [],
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

/**
 * Map multiple projects to response DTOs
 */
export function toProjectListResponse(
  projects: Array<Record<string, unknown>>,
  page: number,
  limit: number,
  total: number
): ProjectListResponseDTO {
  return {
    projects: projects.map(toProjectResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}

/**
 * Calculate project completion percentage
 */
function calculateCompletionPercentage(project: Record<string, unknown>): number {
  if (!project.stats?.totalKeys) return 0;
  return Math.round(
    ((project.stats.translatedKeys || 0) / project.stats.totalKeys) * 100
  );
}

/**
 * Validate and parse create project request
 */
export function parseCreateProjectDTO(data: unknown): CreateProjectDTO {
  return CreateProjectDTO.parse(data);
}

/**
 * Validate and parse update project request
 */
export function parseUpdateProjectDTO(data: unknown): UpdateProjectDTO {
  return UpdateProjectDTO.parse(data);
}

/**
 * Validate and parse project filters
 */
export function parseProjectFilterDTO(data: unknown): ProjectFilterDTO {
  return ProjectFilterDTO.parse(data);
}