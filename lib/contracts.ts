import { z } from 'zod';
import { OpenAPIRegistry, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';

extendZodWithOpenApi(z);

// Base Types
export const ProjectSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100),
  description: z.string().optional(),
  createdAt: z.string().datetime(),
  createdBy: z.string().uuid(),
});

export const MemberRoleSchema = z.enum(['owner', 'manager', 'translator', 'reviewer', 'viewer']);

export const MemberSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  role: MemberRoleSchema,
  addedAt: z.string().datetime(),
});

export const NamespaceSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().optional(),
});

export const VariableSchema = z.object({
  name: z.string(),
  type: z.enum(['string', 'number', 'date']),
  required: z.boolean(),
});

export const KeySchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  namespaceId: z.string().uuid(),
  keyPath: z.string().min(1),
  description: z.string().optional(),
  tags: z.array(z.string()).default([]),
  screenshots: z.array(z.string()).default([]),
  contextNotes: z.string().optional(),
  variables: z.array(VariableSchema).default([]),
  pluralization: z.boolean().default(false),
  createdBy: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const TranslationStatusSchema = z.enum(['draft', 'review', 'approved', 'rejected']);

export const TranslationHistorySchema = z.object({
  version: z.number(),
  text: z.string(),
  status: TranslationStatusSchema,
  changedBy: z.string().uuid(),
  changedAt: z.string().datetime(),
  comment: z.string().optional(),
});

export const TranslationSchema = z.object({
  id: z.string().uuid(),
  keyId: z.string().uuid(),
  text: z.string(),
  status: TranslationStatusSchema,
  version: z.number(),
  history: z.array(TranslationHistorySchema).default([]),
  lastEditedBy: z.string().uuid().optional(),
  updatedAt: z.string().datetime(),
});

export const CommentSchema = z.object({
  id: z.string().uuid(),
  keyId: z.string().uuid(),
  body: z.string().min(1),
  authorId: z.string().uuid(),
  createdAt: z.string().datetime(),
});

export const ActivitySchema = z.object({
  id: z.string().uuid(),
  actorId: z.string().uuid(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  before: z.unknown().optional(),
  after: z.unknown().optional(),
  createdAt: z.string().datetime(),
});

export const ImportReportSchema = z.object({
  created: z.number(),
  updated: z.number(),
  conflicts: z.array(z.object({
    keyPath: z.string(),
    reason: z.string(),
  })),
  errors: z.array(z.object({
    row: z.number(),
    message: z.string(),
  })),
});

export const ErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

// Request/Response Schemas
export const PaginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    nextCursor: z.string().optional(),
  });

// Auth
export const SessionResponseSchema = z.union([
  z.object({ userId: z.string().uuid() }),
  z.object({ userId: z.null() }),
]);

// Projects
export const CreateProjectRequestSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100),
  description: z.string().optional(),
});

export const UpdateProjectRequestSchema = CreateProjectRequestSchema.partial();

export const ProjectsResponseSchema = PaginatedResponseSchema(ProjectSchema);

// Members
export const AddMemberRequestSchema = z.object({
  userEmail: z.string().email(),
  role: MemberRoleSchema,
});

export const MembersResponseSchema = z.object({
  items: z.array(MemberSchema),
});

// Namespaces
export const CreateNamespaceRequestSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
});

export const NamespacesResponseSchema = z.object({
  items: z.array(NamespaceSchema),
});

// Keys
export const CreateKeyRequestSchema = z.object({
  keyPath: z.string().min(1),
  namespaceId: z.string().uuid(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  variables: z.array(VariableSchema).optional(),
  pluralization: z.boolean().optional(),
});

export const UpdateKeyRequestSchema = CreateKeyRequestSchema.partial();

export const KeysQuerySchema = z.object({
  search: z.string().optional(),
  status: TranslationStatusSchema.optional(),
  tag: z.string().optional(),
  ns: z.string().uuid().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export const KeysResponseSchema = PaginatedResponseSchema(KeySchema);

// Translations
export const UpdateTranslationRequestSchema = z.object({
  text: z.string().optional(),
  status: TranslationStatusSchema.optional(),
  comment: z.string().optional(),
});

export const BulkTranslationOperationSchema = z.object({
  status: TranslationStatusSchema.optional(),
  addTags: z.array(z.string()).optional(),
  removeTags: z.array(z.string()).optional(),
});

export const BulkTranslationRequestSchema = z.object({
  ids: z.array(z.string().uuid()),
  ops: BulkTranslationOperationSchema,
});

export const BulkTranslationResponseSchema = z.object({
  updated: z.number(),
});

// Comments
export const CreateCommentRequestSchema = z.object({
  body: z.string().min(1),
});

export const CommentsResponseSchema = z.object({
  items: z.array(CommentSchema),
});

// Search
export const SearchQuerySchema = z.object({
  q: z.string().min(1),
  projectId: z.string().uuid().optional(),
  filters: z.record(z.string()).optional(),
});

export const SearchResultSchema = z.object({
  entityType: z.enum(['key', 'translation', 'comment']),
  entityId: z.string(),
  snippet: z.string(),
});

export const SearchResponseSchema = z.object({
  items: z.array(SearchResultSchema),
});

// Import/Export
export const ImportRequestSchema = z.object({
  payload: z.union([z.string(), z.record(z.unknown())]),
  dryRun: z.boolean().optional(),
});

export const ExportRequestSchema = z.object({
  projectId: z.string().uuid(),
  format: z.enum(['json_flat', 'json_nested', 'csv']),
});

// Activity
export const ActivityQuerySchema = z.object({
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export const ActivityResponseSchema = PaginatedResponseSchema(ActivitySchema);

// AI Translation
export const AiSuggestRequestSchema = z.object({
  projectId: z.string().uuid(),
  keyId: z.string().uuid(),
  sourceText: z.string(),
  sourceLang: z.string().optional(),
  targetLang: z.string(),
  style: z.enum(['formal', 'casual', 'concise', 'marketing']).optional(),
  glossary: z.array(z.object({
    term: z.string(),
    translation: z.string(),
  })).optional(),
});

export const AiSuggestResponseSchema = z.object({
  suggestion: z.string(),
  rationale: z.string().optional(),
  quality: z.enum(['low', 'medium', 'high']),
  tokenUsage: z.object({
    input: z.number(),
    output: z.number(),
    total: z.number(),
  }).optional(),
});

// Success Response
export const SuccessResponseSchema = z.object({
  ok: z.literal(true),
});

// Type exports
export type Project = z.infer<typeof ProjectSchema>;
export type Member = z.infer<typeof MemberSchema>;
export type MemberRole = z.infer<typeof MemberRoleSchema>;
export type Namespace = z.infer<typeof NamespaceSchema>;
export type Key = z.infer<typeof KeySchema>;
export type Translation = z.infer<typeof TranslationSchema>;
export type TranslationStatus = z.infer<typeof TranslationStatusSchema>;
export type Comment = z.infer<typeof CommentSchema>;
export type Activity = z.infer<typeof ActivitySchema>;
export type ImportReport = z.infer<typeof ImportReportSchema>;
export type SearchResult = z.infer<typeof SearchResultSchema>;
export type AiSuggestRequest = z.infer<typeof AiSuggestRequestSchema>;
export type AiSuggestResponse = z.infer<typeof AiSuggestResponseSchema>;

// OpenAPI Generator
export function generateOpenAPISpec() {
  const registry = new OpenAPIRegistry();

  // Register schemas
  registry.register('Project', ProjectSchema);
  registry.register('Member', MemberSchema);
  registry.register('Namespace', NamespaceSchema);
  registry.register('Key', KeySchema);
  registry.register('Translation', TranslationSchema);
  registry.register('Comment', CommentSchema);
  registry.register('Activity', ActivitySchema);
  registry.register('Error', ErrorSchema);

  // Define paths
  registry.registerPath({
    method: 'get',
    path: '/api/auth/session',
    summary: 'Get current session',
    responses: {
      200: {
        description: 'Session information',
        content: {
          'application/json': {
            schema: SessionResponseSchema,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/api/projects',
    summary: 'List projects',
    responses: {
      200: {
        description: 'List of projects',
        content: {
          'application/json': {
            schema: ProjectsResponseSchema,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/api/projects',
    summary: 'Create project',
    request: {
      body: {
        content: {
          'application/json': {
            schema: CreateProjectRequestSchema,
          },
        },
      },
    },
    responses: {
      201: {
        description: 'Created project',
        content: {
          'application/json': {
            schema: ProjectSchema,
          },
        },
      },
    },
  });

  // Add more paths as needed...

  return registry.definitions;
}