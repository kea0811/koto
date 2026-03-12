/**
 * In-memory cache service with TTL support
 * Can be replaced with Redis in production
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class CacheService {
  private static instance: CacheService;
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private timers: Map<string, NodeJS.Timeout> = new Map();

  private constructor() {
    // Private constructor for singleton
  }

  /**
   * Get singleton instance
   */
  static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  /**
   * Get data from cache or fetch it
   * @param key Cache key
   * @param fetcher Function to fetch data if not in cache
   * @param ttl Time to live in seconds
   */
  async get<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = 60
  ): Promise<T> {
    // Check if we have valid cached data
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    // Fetch new data
    try {
      const data = await fetcher();
      this.set(key, data, ttl);
      return data;
    } catch (error) {
      // If fetch fails and we have expired cache, return it
      if (cached) {
        console.warn(`Cache miss for ${key}, returning stale data`, error);
        return cached.data;
      }
      throw error;
    }
  }

  /**
   * Set data in cache
   */
  set<T>(key: string, data: T, ttl: number = 60): void {
    // Clear existing timer if any
    const existingTimer = this.timers.get(key);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // Set new cache entry
    const expiresAt = Date.now() + ttl * 1000;
    this.cache.set(key, { data, expiresAt });

    // Set cleanup timer
    const timer = setTimeout(() => {
      this.delete(key);
    }, ttl * 1000);
    this.timers.set(key, timer);
  }

  /**
   * Delete from cache
   */
  delete(key: string): void {
    this.cache.delete(key);
    const timer = this.timers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(key);
    }
  }

  /**
   * Clear all cache
   */
  clear(): void {
    // Clear all timers
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.cache.clear();
  }

  /**
   * Invalidate cache entries matching pattern
   */
  invalidate(pattern: string): void {
    const keys = Array.from(this.cache.keys());
    for (const key of keys) {
      if (key.startsWith(pattern)) {
        this.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    size: number;
    keys: string[];
    memoryUsage: number;
  } {
    const keys = Array.from(this.cache.keys());
    return {
      size: this.cache.size,
      keys,
      memoryUsage: this.estimateMemoryUsage(),
    };
  }

  /**
   * Estimate memory usage (rough estimate)
   */
  private estimateMemoryUsage(): number {
    let bytes = 0;
    for (const [key, entry] of this.cache.entries()) {
      bytes += key.length * 2; // Rough estimate for string
      bytes += JSON.stringify(entry.data).length * 2;
    }
    return bytes;
  }

  /**
   * Warm up cache with frequently accessed data
   */
  async warmUp(items: Array<{ key: string; fetcher: () => Promise<any>; ttl?: number }>) {
    const promises = items.map(({ key, fetcher, ttl }) =>
      this.get(key, fetcher, ttl).catch(error => {
        console.error(`Failed to warm up cache for ${key}:`, error);
      })
    );
    await Promise.all(promises);
  }
}

/**
 * React Query cache configuration
 */
export const reactQueryCacheConfig = {
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
      retry: 2,
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
    },
    mutations: {
      retry: 1,
      retryDelay: 1000,
    },
  },
};

/**
 * Cache key factory for React Query
 */
export const cacheKeys = {
  // Projects
  projects: {
    all: ['projects'] as const,
    lists: () => [...cacheKeys.projects.all, 'list'] as const,
    list: (filters: Record<string, unknown>) => [...cacheKeys.projects.lists(), filters] as const,
    details: () => [...cacheKeys.projects.all, 'detail'] as const,
    detail: (id: string) => [...cacheKeys.projects.details(), id] as const,
    stats: (id: string) => [...cacheKeys.projects.detail(id), 'stats'] as const,
  },

  // Translations
  translations: {
    all: ['translations'] as const,
    lists: () => [...cacheKeys.translations.all, 'list'] as const,
    list: (projectId: string, filters: Record<string, unknown>) => 
      [...cacheKeys.translations.lists(), projectId, filters] as const,
    detail: (id: string) => [...cacheKeys.translations.all, 'detail', id] as const,
  },

  // Languages
  languages: {
    all: ['languages'] as const,
    list: () => [...cacheKeys.languages.all, 'list'] as const,
    detail: (code: string) => [...cacheKeys.languages.all, 'detail', code] as const,
  },

  // User
  user: {
    current: ['user', 'current'] as const,
    profile: (id: string) => ['user', 'profile', id] as const,
    preferences: () => ['user', 'preferences'] as const,
  },

  // Activity
  activity: {
    all: ['activity'] as const,
    project: (projectId: string) => [...cacheKeys.activity.all, 'project', projectId] as const,
    user: (userId: string) => [...cacheKeys.activity.all, 'user', userId] as const,
  },
};