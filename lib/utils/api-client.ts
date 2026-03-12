import { createClient } from '@/lib/supabase/client';

interface FetchOptions extends RequestInit {
  requireAuth?: boolean;
  skipCSRF?: boolean;
}

/**
 * Get the current user's access token from Supabase
 */
async function getAccessToken(): Promise<string | null> {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
}

/**
 * Get CSRF token from meta tag or cookie
 */
function getCSRFToken(): string | null {
  if (typeof document === 'undefined') return null;
  
  // Check meta tags
  const metaToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ||
                    document.querySelector('meta[name="x-csrf-token"]')?.getAttribute('content');
  if (metaToken) return metaToken;
  
  // Check cookies
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === 'csrf-token') {
      return decodeURIComponent(value);
    }
  }
  
  return null;
}

/**
 * Make an authenticated API request with Bearer token
 */
export async function authenticatedFetch(
  url: string, 
  options: FetchOptions = {}
): Promise<Response> {
  const { requireAuth = true, skipCSRF = false, headers = {}, ...restOptions } = options;
  
  // Get the access token
  const token = await getAccessToken();
  
  if (requireAuth && !token) {
    throw new Error('No authentication token available');
  }
  
  // Prepare headers with Bearer token
  const authHeaders: HeadersInit = {
    ...headers,
  };
  
  if (token) {
    authHeaders['Authorization'] = `Bearer ${token}`;
  }
  
  // Add CSRF token for non-GET requests
  const method = restOptions.method || 'GET';
  if (!skipCSRF && !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
    const csrfToken = getCSRFToken();
    if (csrfToken) {
      authHeaders['X-CSRF-Token'] = csrfToken;
    }
  }
  
  // Make the request
  return fetch(url, {
    ...restOptions,
    headers: authHeaders,
  });
}

/**
 * Convenience methods for common HTTP methods
 */
export const apiClient = {
  /**
   * GET request with authentication
   */
  async get(url: string, options?: Omit<FetchOptions, 'method'>) {
    return authenticatedFetch(url, {
      ...options,
      method: 'GET',
    });
  },
  
  /**
   * POST request with authentication
   */
  async post(url: string, body?: unknown, options?: Omit<FetchOptions, 'method' | 'body'>) {
    return authenticatedFetch(url, {
      ...options,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  },
  
  /**
   * PUT request with authentication
   */
  async put(url: string, body?: unknown, options?: Omit<FetchOptions, 'method' | 'body'>) {
    return authenticatedFetch(url, {
      ...options,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  },
  
  /**
   * PATCH request with authentication
   */
  async patch(url: string, body?: unknown, options?: Omit<FetchOptions, 'method' | 'body'>) {
    return authenticatedFetch(url, {
      ...options,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  },
  
  /**
   * DELETE request with authentication
   */
  async delete(url: string, options?: Omit<FetchOptions, 'method'>) {
    return authenticatedFetch(url, {
      ...options,
      method: 'DELETE',
    });
  },
};

/**
 * Helper to handle API responses
 */
export async function handleApiResponse<T = unknown>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || `HTTP ${response.status}`);
  }
  
  return response.json();
}