import { useEffect, useState } from 'react';

/**
 * Hook to get and manage CSRF token for API requests
 */
export function useCSRFToken() {
  const [csrfToken, setCSRFToken] = useState<string | null>(null);

  useEffect(() => {
    // Get CSRF token from meta tag or cookie
    const getToken = () => {
      // First check meta tag
      const metaTag = document.querySelector('meta[name="csrf-token"]');
      if (metaTag) {
        return metaTag.getAttribute('content');
      }

      // Then check cookie
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'csrf-token') {
          return decodeURIComponent(value);
        }
      }

      // Finally check response header from initial page load
      const token = document.querySelector('meta[name="x-csrf-token"]')?.getAttribute('content');
      return token || null;
    };

    const token = getToken();
    setCSRFToken(token);

    // Refresh token periodically (every 23 hours to be safe)
    const interval = setInterval(() => {
      // Force page reload to get new token
      window.location.reload();
    }, 23 * 60 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  return csrfToken;
}

/**
 * Helper to add CSRF token to fetch headers
 */
export function withCSRFToken(headers: HeadersInit = {}): HeadersInit {
  const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ||
                document.querySelector('meta[name="x-csrf-token"]')?.getAttribute('content');
  
  if (token) {
    return {
      ...headers,
      'X-CSRF-Token': token,
    };
  }
  
  return headers;
}