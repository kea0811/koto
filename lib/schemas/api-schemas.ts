import { z } from 'zod';

// Project schemas
export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  defaultLanguage: z.string(),
  targetLanguages: z.array(z.string()),
  memberCount: z.number().optional(),
  keyCount: z.number().optional(),
});

export const ProjectListSchema = z.object({
  projects: z.array(ProjectSchema),
  nextCursor: z.string().optional(),
  totalCount: z.number(),
});

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  defaultLanguage: z.string(),
  targetLanguages: z.array(z.string()).min(1),
});

export const UpdateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  defaultLanguage: z.string().optional(),
  targetLanguages: z.array(z.string()).min(1).optional(),
});

// Key schemas
export const KeySchema = z.object({
  id: z.string(),
  projectId: z.string(),
  key: z.string(),
  description: z.string().optional(),
  namespace: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  translations: z.record(z.string(), z.string()).optional(),
});

export const KeyListSchema = z.object({
  keys: z.array(KeySchema),
  nextCursor: z.string().optional(),
  totalCount: z.number(),
});

// Translation schemas
export const TranslationSchema = z.object({
  id: z.string(),
  keyId: z.string(),
  language: z.string(),
  value: z.string(),
  status: z.enum(['pending', 'approved', 'rejected']),
  createdAt: z.string(),
  updatedAt: z.string(),
  translatedBy: z.string().optional(),
  approvedBy: z.string().optional(),
});

export const UpdateTranslationSchema = z.object({
  value: z.string(),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
});

// Comment schemas
export const CommentSchema = z.object({
  id: z.string(),
  keyId: z.string(),
  userId: z.string(),
  userName: z.string().optional(),
  userAvatar: z.string().optional(),
  content: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const CommentListSchema = z.object({
  comments: z.array(CommentSchema),
  totalCount: z.number(),
});

export const CreateCommentSchema = z.object({
  content: z.string().min(1).max(1000),
});

// Activity schemas
export const ActivitySchema = z.object({
  id: z.string(),
  type: z.enum(['project_created', 'key_added', 'translation_updated', 'member_joined', 'comment_added']),
  projectId: z.string().optional(),
  userId: z.string(),
  userName: z.string().optional(),
  userAvatar: z.string().optional(),
  description: z.string(),
  metadata: z.record(z.unknown()).optional(),
  createdAt: z.string(),
});

export const ActivityListSchema = z.object({
  activities: z.array(ActivitySchema),
  nextCursor: z.string().optional(),
  totalCount: z.number(),
});

// Generic response schemas
export const SuccessResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

export const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
  statusCode: z.number(),
});

export const PaginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema),
    pagination: z.object({
      page: z.number(),
      pageSize: z.number(),
      totalPages: z.number(),
      totalItems: z.number(),
    }),
  });