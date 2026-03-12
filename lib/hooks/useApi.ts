/**
 * Enhanced API hooks with better error handling, caching, and type safety
 * Provides a consistent interface for API calls with React Query
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { AxiosRequestConfig } from 'axios';
import { z } from 'zod';
import { apiClient, ApiError } from '@/lib/api';
import {
  ProjectSchema,
  ProjectListSchema,
  CreateProjectSchema,
  UpdateProjectSchema,
  KeyListSchema,
  TranslationSchema,
  UpdateTranslationSchema,
  CommentListSchema,
  CreateCommentSchema,
  ActivityListSchema,
} from '@/lib/schemas/api-schemas';
import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';

interface ApiQueryOptions<TResponse> extends Omit<UseQueryOptions<TResponse, ApiError>, 'queryKey' | 'queryFn'> {
  responseSchema: z.ZodType<TResponse>;
}

interface ApiMutationOptions<TRequest, TResponse> extends Omit<UseMutationOptions<TResponse, ApiError, TRequest>, 'mutationFn'> {
  requestSchema?: z.ZodType<TRequest>;
  responseSchema: z.ZodType<TResponse>;
  invalidateKeys?: string[][];
}

export function useApiQuery<TResponse>(
  key: string[],
  config: AxiosRequestConfig & { responseSchema: z.ZodType<TResponse> },
  options?: Omit<ApiQueryOptions<TResponse>, 'responseSchema'>
) {
  return useQuery<TResponse, ApiError>({
    queryKey: key,
    queryFn: () => apiClient.request<unknown, TResponse>(config),
    ...options,
  });
}

export function useApiMutation<TRequest = unknown, TResponse = unknown>(
  config: Omit<AxiosRequestConfig, 'data'> & {
    requestSchema?: z.ZodType<TRequest>;
    responseSchema: z.ZodType<TResponse>;
  },
  options?: ApiMutationOptions<TRequest, TResponse>
) {
  const queryClient = useQueryClient();

  return useMutation<TResponse, ApiError, TRequest>({
    mutationFn: (data?: TRequest) =>
      apiClient.request<TRequest, TResponse>({
        ...config,
        data,
      }),
    onSuccess: (data, variables, context) => {
      // Invalidate specified queries
      if (options?.invalidateKeys) {
        options.invalidateKeys.forEach((key) => {
          queryClient.invalidateQueries({ queryKey: key });
        });
      }
      
      // Call original onSuccess if provided
      options?.onSuccess?.(data, variables, context);
    },
    ...options,
  });
}

// Specific hooks for common operations
export function useProjects(cursor?: string) {
  return useApiQuery(
    ['projects', cursor],
    {
      method: 'GET',
      url: '/api/projects',
      params: { cursor },
      responseSchema: ProjectListSchema,
    }
  );
}

export function useProject(idOrSlug: string) {
  return useApiQuery(
    ['project', idOrSlug],
    {
      method: 'GET',
      url: `/api/projects/${idOrSlug}`,
      responseSchema: ProjectSchema,
    },
    {
      enabled: !!idOrSlug,
    }
  );
}

export function useCreateProject() {
  return useApiMutation(
    {
      method: 'POST',
      url: '/api/projects',
      requestSchema: CreateProjectSchema,
      responseSchema: ProjectSchema,
    },
    {
      invalidateKeys: [['projects']],
    }
  );
}

export function useUpdateProject(id: string) {
  return useApiMutation(
    {
      method: 'PATCH',
      url: `/api/projects/${id}`,
      requestSchema: UpdateProjectSchema,
      responseSchema: ProjectSchema,
    },
    {
      invalidateKeys: [['projects'], ['project', id]],
    }
  );
}

export function useKeys(projectId: string, filters?: Record<string, unknown>) {
  return useApiQuery(
    ['keys', projectId, filters],
    {
      method: 'GET',
      url: `/api/projects/${projectId}/keys`,
      params: filters,
      responseSchema: KeyListSchema,
    },
    {
      enabled: !!projectId,
    }
  );
}

export function useTranslation(keyId: string) {
  return useApiQuery(
    ['translation', keyId],
    {
      method: 'GET',
      url: `/api/keys/${keyId}/translation`,
      responseSchema: TranslationSchema,
    },
    {
      enabled: !!keyId,
    }
  );
}

export function useUpdateTranslation(id: string) {
  return useApiMutation(
    {
      method: 'PATCH',
      url: `/api/translations/${id}`,
      requestSchema: UpdateTranslationSchema,
      responseSchema: TranslationSchema,
    },
    {
      invalidateKeys: [['translation'], ['keys']],
    }
  );
}

export function useComments(keyId: string) {
  return useApiQuery(
    ['comments', keyId],
    {
      method: 'GET',
      url: `/api/keys/${keyId}/comments`,
      responseSchema: CommentListSchema,
    },
    {
      enabled: !!keyId,
    }
  );
}

export function useCreateComment(keyId: string) {
  return useApiMutation(
    {
      method: 'POST',
      url: `/api/keys/${keyId}/comments`,
      requestSchema: CreateCommentSchema,
      responseSchema: CommentListSchema,
    },
    {
      invalidateKeys: [['comments', keyId]],
    }
  );
}

export function useActivity(filters?: Record<string, unknown>) {
  return useApiQuery(
    ['activity', filters],
    {
      method: 'GET',
      url: '/api/activity',
      params: filters,
      responseSchema: ActivityListSchema,
    }
  );
}

// ============ Enhanced API Hooks ============

interface UseApiOptions {
  onSuccess?: (data: unknown) => void;
  onError?: (error: Error) => void;
  showErrorToast?: boolean;
  showSuccessToast?: boolean;
  successMessage?: string;
  errorMessage?: string;
  retryCount?: number;
  retryDelay?: number;
}

/**
 * Hook for debounced API calls (e.g., search)
 */
export function useDebouncedApi<T = unknown>(
  apiFunction: (...args: unknown[]) => Promise<T>,
  delay: number = 500,
  options: UseApiOptions = {}
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout>();
  
  const execute = useCallback((...args: unknown[]) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    return new Promise<T | null>((resolve) => {
      timeoutRef.current = setTimeout(async () => {
        setLoading(true);
        setError(null);
        
        try {
          const result = await apiFunction(...args);
          setData(result);
          options.onSuccess?.(result);
          
          if (options.showSuccessToast && options.successMessage) {
            toast.success(options.successMessage);
          }
          
          resolve(result);
        } catch (err) {
          const error = err as Error;
          setError(error);
          options.onError?.(error);
          
          if (options.showErrorToast) {
            toast.error(options.errorMessage || error.message);
          }
          
          resolve(null);
        } finally {
          setLoading(false);
        }
      }, delay);
    });
  }, [apiFunction, delay, options]);
  
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);
  
  return { data, loading, error, execute };
}

/**
 * Hook for polling API endpoints
 */
export function usePollingApi<T = unknown>(
  apiFunction: () => Promise<T>,
  interval: number = 5000,
  options: UseApiOptions & {
    enabled?: boolean;
    stopOnError?: boolean;
  } = {}
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const intervalRef = useRef<NodeJS.Timeout>();
  
  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await apiFunction();
      setData(result);
      options.onSuccess?.(result);
      return result;
    } catch (err) {
      const error = err as Error;
      setError(error);
      options.onError?.(error);
      
      if (options.stopOnError && intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      return null;
    } finally {
      setLoading(false);
    }
  }, [apiFunction, options]);
  
  useEffect(() => {
    if (!options.enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      return;
    }
    
    // Initial fetch
    execute();
    
    // Set up polling
    intervalRef.current = setInterval(execute, interval);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [options.enabled, interval, execute]);
  
  return { data, loading, error, execute };
}