'use client';

/**
 * React Query Provider with caching configuration
 * Provides optimized caching strategy for the entire application
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ReactNode, useState } from 'react';
import { reactQueryCacheConfig } from '@/lib/cache/CacheService';

interface ReactQueryProviderProps {
  children: ReactNode;
}

export function ReactQueryProvider({ children }: ReactQueryProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Use cache configuration from CacheService
            ...reactQueryCacheConfig.defaultOptions.queries,
            // Additional overrides if needed
            refetchOnMount: false,
            refetchOnWindowFocus: false,
            retry: (failureCount, error: unknown) => {
              // Don't retry on 4xx errors
              const httpError = error as { status?: number };
              if (httpError?.status && httpError.status >= 400 && httpError.status < 500) {
                return false;
              }
              return failureCount < 2;
            },
          },
          mutations: {
            ...reactQueryCacheConfig.defaultOptions.mutations,
            // Optimistic updates are handled in individual hooks
            onError: (error: unknown) => {
              // Global error handling
              console.error('Mutation error:', error);
            },
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools 
          initialIsOpen={false} 
          position="bottom-right"
          buttonPosition="bottom-right"
        />
      )}
    </QueryClientProvider>
  );
}