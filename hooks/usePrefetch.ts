'use client';

import { useCallback, useRef } from 'react';

// Cache for prefetched data
const prefetchCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL = 60000; // 1 minute

export function usePrefetch() {
  const prefetchTimeouts = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const prefetchData = useCallback(async (url: string, delay = 100) => {
    // Clear any existing timeout for this URL
    const existingTimeout = prefetchTimeouts.current.get(url);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // Set a new timeout to debounce rapid hover events
    const timeout = setTimeout(async () => {
      // Check cache first
      const cached = prefetchCache.get(url);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return;
      }

      try {
        // Prefetch the data
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'X-Prefetch': 'true', // Indicate this is a prefetch request
          },
        });

        if (response.ok) {
          const data = await response.json();
          prefetchCache.set(url, {
            data,
            timestamp: Date.now(),
          });
        }
      } catch (error) {
        // Silently fail prefetch requests
        console.debug('Prefetch failed:', url);
      }

      prefetchTimeouts.current.delete(url);
    }, delay);

    prefetchTimeouts.current.set(url, timeout);
  }, []);

  const getCachedData = useCallback((url: string) => {
    const cached = prefetchCache.get(url);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }
    return null;
  }, []);

  const clearCache = useCallback((url?: string) => {
    if (url) {
      prefetchCache.delete(url);
    } else {
      prefetchCache.clear();
    }
  }, []);

  return {
    prefetchData,
    getCachedData,
    clearCache,
  };
}

// Hook to prefetch navigation data
export function useNavigationPrefetch() {
  const { prefetchData } = usePrefetch();

  const prefetchRoute = useCallback((href: string) => {
    // Prefetch common API endpoints based on route
    switch (true) {
      case href === '/dashboard':
        prefetchData('/api/dashboard/stats');
        prefetchData('/api/dashboard/recent');
        break;
      case href === '/projects':
        prefetchData('/api/projects');
        break;
      case href === '/teams':
        prefetchData('/api/teams');
        break;
      case href === '/review':
        prefetchData('/api/reviews');
        prefetchData('/api/reviews/count');
        break;
      case href.startsWith('/projects/'):
        const slug = href.split('/')[2];
        if (slug) {
          prefetchData(`/api/projects/${slug}`);
          prefetchData(`/api/projects/${slug}/keys`);
        }
        break;
    }
  }, [prefetchData]);

  return { prefetchRoute };
}