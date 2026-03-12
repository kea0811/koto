/**
 * Custom hook for translation-related operations
 * Separates business logic from UI components
 */

import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { cacheKeys } from '@/lib/cache/CacheService';
import { 
  TranslationFilterDTO,
  CreateTranslationKeyDTO,
  UpdateTranslationDTO,
  ImportTranslationsDTO,
  ExportTranslationsDTO
} from '@/lib/dto/translation.dto';
import { toast } from 'sonner';

// Placeholder service (to be implemented)
const TranslationService = {
  async getTranslations(filters: TranslationFilterDTO) {
    // Implementation would call the actual API
    return { keys: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 0 }, summary: {} };
  },
  async getTranslationKey(keyId: string) {
    return {};
  },
  async createTranslationKey(projectId: string, data: CreateTranslationKeyDTO) {
    return {};
  },
  async updateTranslation(keyId: string, language: string, data: UpdateTranslationDTO) {
    return {};
  },
  async deleteTranslationKey(keyId: string) {
    return { success: true };
  },
  async bulkUpdateTranslations(updates: Array<Record<string, unknown>>) {
    return { updated: updates.length };
  },
  async searchTranslations(projectId: string, query: string) {
    return [];
  },
  async exportTranslations(projectId: string, options: ExportTranslationsDTO) {
    return '';
  },
  async importTranslations(projectId: string, data: ImportTranslationsDTO) {
    return { imported: 0, skipped: 0, errors: [] };
  },
  async getTranslationHistory(keyId: string, language: string) {
    return [];
  },
  async approveTranslation(keyId: string, language: string) {
    return {};
  },
  async rejectTranslation(keyId: string, language: string, reason: string) {
    return {};
  }
};

/**
 * Hook to fetch translations with filters
 */
export function useTranslations(filters: TranslationFilterDTO) {
  return useQuery({
    queryKey: cacheKeys.translations.list(filters.projectId, filters),
    queryFn: () => TranslationService.getTranslations(filters),
    enabled: !!filters.projectId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Hook for infinite scroll of translations
 */
export function useInfiniteTranslations(
  projectId: string,
  baseFilters: Omit<TranslationFilterDTO, 'page'>
) {
  return useInfiniteQuery({
    queryKey: cacheKeys.translations.list(projectId, baseFilters),
    queryFn: ({ pageParam = 1 }) => 
      TranslationService.getTranslations({
        ...baseFilters,
        projectId,
        page: pageParam,
      }),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination;
      return page < totalPages ? page + 1 : undefined;
    },
    enabled: !!projectId,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Hook to fetch a single translation key
 */
export function useTranslationKey(keyId: string) {
  return useQuery({
    queryKey: cacheKeys.translations.detail(keyId),
    queryFn: () => TranslationService.getTranslationKey(keyId),
    enabled: !!keyId,
    staleTime: 60 * 1000, // 1 minute
  });
}

/**
 * Hook to create a new translation key
 */
export function useCreateTranslationKey(projectId: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: CreateTranslationKeyDTO) => 
      TranslationService.createTranslationKey(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.list(projectId, {}) 
      });
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.projects.stats(projectId) 
      });
      toast.success('Translation key created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create translation key');
    },
  });
}

/**
 * Hook to update a translation
 */
export function useUpdateTranslation(keyId: string, language: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: UpdateTranslationDTO) => 
      TranslationService.updateTranslation(keyId, language, data),
    onMutate: async (newData) => {
      // Cancel outgoing queries
      await queryClient.cancelQueries({ 
        queryKey: cacheKeys.translations.detail(keyId) 
      });
      
      // Snapshot previous value
      const previousTranslation = queryClient.getQueryData(
        cacheKeys.translations.detail(keyId)
      );
      
      // Optimistically update
      queryClient.setQueryData(
        cacheKeys.translations.detail(keyId),
        (old: unknown) => {
          const oldData = old as Record<string, unknown> | undefined;
          const oldTranslations = oldData?.translations as Record<string, Record<string, unknown>> | undefined;
          return {
            ...oldData,
            translations: {
              ...oldTranslations,
              [language]: {
                ...oldTranslations?.[language],
                ...newData,
                updatedAt: new Date(),
              },
            },
          };
        }
      );
      
      return { previousTranslation };
    },
    onError: (err, newData, context) => {
      // Rollback on error
      if (context?.previousTranslation) {
        queryClient.setQueryData(
          cacheKeys.translations.detail(keyId),
          context.previousTranslation
        );
      }
      toast.error('Failed to update translation');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.detail(keyId) 
      });
      toast.success('Translation updated successfully');
    },
  });
}

/**
 * Hook to delete a translation key
 */
export function useDeleteTranslationKey() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (keyId: string) => 
      TranslationService.deleteTranslationKey(keyId),
    onSuccess: (_, keyId) => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.lists() 
      });
      queryClient.removeQueries({ 
        queryKey: cacheKeys.translations.detail(keyId) 
      });
      toast.success('Translation key deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete translation key');
    },
  });
}

/**
 * Hook for bulk translation updates
 */
export function useBulkUpdateTranslations(projectId: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (updates: Array<{
      keyId: string;
      language: string;
      value: string;
      status?: 'draft' | 'pending' | 'approved' | 'rejected';
    }>) => TranslationService.bulkUpdateTranslations(updates),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.list(projectId, {}) 
      });
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.projects.stats(projectId) 
      });
      toast.success(`Updated ${result.updated} translations`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update translations');
    },
  });
}

/**
 * Hook to search translations
 */
export function useSearchTranslations(projectId: string, query: string) {
  return useQuery({
    queryKey: ['translations-search', projectId, query],
    queryFn: () => TranslationService.searchTranslations(projectId, query),
    enabled: !!projectId && !!query && query.length >= 2,
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Hook to export translations
 */
export function useExportTranslations(projectId: string) {
  return useMutation({
    mutationFn: (options: ExportTranslationsDTO) => 
      TranslationService.exportTranslations(projectId, options),
    onSuccess: (data, options) => {
      // Create download link
      const mimeTypes: Record<string, string> = {
        json: 'application/json',
        csv: 'text/csv',
        yaml: 'text/yaml',
        po: 'text/x-po',
        xliff: 'application/xliff+xml',
      };
      
      const blob = new Blob([data], { 
        type: mimeTypes[options.format] || 'text/plain' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `translations-${projectId}.${options.format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Translations exported successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to export translations');
    },
  });
}

/**
 * Hook to import translations
 */
export function useImportTranslations(projectId: string) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: ImportTranslationsDTO) => 
      TranslationService.importTranslations(projectId, data),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.list(projectId, {}) 
      });
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.projects.stats(projectId) 
      });
      
      if (result.errors.length > 0) {
        toast.warning(
          `Imported ${result.imported} translations with ${result.errors.length} errors`
        );
      } else {
        toast.success(`Imported ${result.imported} translations successfully`);
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to import translations');
    },
  });
}

/**
 * Hook to get translation history
 */
export function useTranslationHistory(keyId: string, language: string) {
  return useQuery({
    queryKey: ['translation-history', keyId, language],
    queryFn: () => TranslationService.getTranslationHistory(keyId, language),
    enabled: !!keyId && !!language,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to approve a translation
 */
export function useApproveTranslation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ keyId, language }: { keyId: string; language: string }) => 
      TranslationService.approveTranslation(keyId, language),
    onSuccess: (_, { keyId }) => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.detail(keyId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.lists() 
      });
      toast.success('Translation approved');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to approve translation');
    },
  });
}

/**
 * Hook to reject a translation
 */
export function useRejectTranslation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ keyId, language, reason }: { 
      keyId: string; 
      language: string; 
      reason: string;
    }) => TranslationService.rejectTranslation(keyId, language, reason),
    onSuccess: (_, { keyId }) => {
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.detail(keyId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: cacheKeys.translations.lists() 
      });
      toast.success('Translation rejected');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to reject translation');
    },
  });
}

/**
 * Hook for keyboard shortcuts in translation editor
 */
export function useTranslationKeyboardShortcuts(
  onSave: () => void,
  onCancel: () => void,
  onNext?: () => void,
  onPrevious?: () => void
) {
  // Implementation would add keyboard event listeners
  // For example: Cmd+S to save, Esc to cancel, Tab to next
}