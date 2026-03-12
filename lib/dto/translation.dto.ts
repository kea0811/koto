/**
 * Data Transfer Objects for Translation domain
 */

import { z } from 'zod';

// ==================== Request DTOs ====================

export const CreateTranslationKeyDTO = z.object({
  key: z.string().min(1).max(200),
  namespace: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
  defaultValue: z.string(),
  maxLength: z.number().positive().optional(),
  isPlural: z.boolean().default(false),
  tags: z.array(z.string()).max(10).optional(),
});

export type CreateTranslationKeyDTO = z.infer<typeof CreateTranslationKeyDTO>;

export const UpdateTranslationDTO = z.object({
  value: z.string(),
  status: z.enum(['draft', 'pending', 'approved', 'rejected']).optional(),
  notes: z.string().max(500).optional(),
});

export type UpdateTranslationDTO = z.infer<typeof UpdateTranslationDTO>;

export const TranslationFilterDTO = z.object({
  projectId: z.string(),
  language: z.string().optional(),
  namespace: z.string().optional(),
  status: z.enum(['draft', 'pending', 'approved', 'rejected', 'all']).optional(),
  search: z.string().optional(),
  hasTranslation: z.boolean().optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(50),
});

export type TranslationFilterDTO = z.infer<typeof TranslationFilterDTO>;

// ==================== Response DTOs ====================

export interface TranslationKeyResponseDTO {
  id: string;
  key: string;
  namespace?: string;
  description?: string;
  defaultValue: string;
  maxLength?: number;
  isPlural: boolean;
  tags: string[];
  translations: Record<string, TranslationValueDTO>;
  createdAt: Date;
  updatedAt: Date;
}

export interface TranslationValueDTO {
  id: string;
  language: string;
  value: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  translator?: {
    id: string;
    name: string;
  };
  reviewer?: {
    id: string;
    name: string;
  };
  notes?: string;
  updatedAt: Date;
}

export interface TranslationListResponseDTO {
  keys: TranslationKeyResponseDTO[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    totalKeys: number;
    translatedKeys: number;
    approvedKeys: number;
    pendingKeys: number;
  };
}

// ==================== Import/Export DTOs ====================

export interface ImportTranslationsDTO {
  format: 'json' | 'csv' | 'yaml' | 'po' | 'xliff';
  data: string | Record<string, unknown>;
  options: {
    overwrite: boolean;
    autoApprove: boolean;
    namespace?: string;
    language?: string;
  };
}

export interface ExportTranslationsDTO {
  format: 'json' | 'csv' | 'yaml' | 'po' | 'xliff';
  languages: string[];
  namespaces?: string[];
  includeEmptyTranslations: boolean;
  includeMetadata: boolean;
}

// ==================== Mapper Functions ====================

export function toTranslationKeyResponse(key: Record<string, unknown>): TranslationKeyResponseDTO {
  const translations: Record<string, TranslationValueDTO> = {};
  
  if (key.translations) {
    for (const translation of key.translations) {
      translations[translation.language] = {
        id: translation._id?.toString() || translation.id,
        language: translation.language,
        value: translation.value,
        status: translation.status,
        translator: translation.translator ? {
          id: translation.translator.id,
          name: translation.translator.name,
        } : undefined,
        reviewer: translation.reviewer ? {
          id: translation.reviewer.id,
          name: translation.reviewer.name,
        } : undefined,
        notes: translation.notes,
        updatedAt: translation.updatedAt,
      };
    }
  }

  return {
    id: key._id?.toString() || key.id,
    key: key.key,
    namespace: key.namespace,
    description: key.description,
    defaultValue: key.defaultValue,
    maxLength: key.maxLength,
    isPlural: key.isPlural || false,
    tags: key.tags || [],
    translations,
    createdAt: key.createdAt,
    updatedAt: key.updatedAt,
  };
}

export function toTranslationListResponse(
  keys: Array<Record<string, unknown>>,
  page: number,
  limit: number,
  total: number
): TranslationListResponseDTO {
  const mappedKeys = keys.map(toTranslationKeyResponse);
  
  // Calculate summary
  const summary = {
    totalKeys: total,
    translatedKeys: 0,
    approvedKeys: 0,
    pendingKeys: 0,
  };

  for (const key of mappedKeys) {
    const translations = Object.values(key.translations);
    if (translations.length > 0) {
      summary.translatedKeys++;
      if (translations.some(t => t.status === 'approved')) {
        summary.approvedKeys++;
      }
      if (translations.some(t => t.status === 'pending')) {
        summary.pendingKeys++;
      }
    }
  }

  return {
    keys: mappedKeys,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    summary,
  };
}