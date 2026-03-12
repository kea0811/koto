import { NextRequest, NextResponse } from 'next/server';
import {
  sanitizeHtml,
  stripHtml,
  sanitizeMongoQuery,
  sanitizeSqlInput,
  sanitizeUrlParam,
  sanitizeEmail,
  sanitizeForDatabase,
  truncateString,
} from '@/lib/security/input-sanitizer';

/**
 * Comprehensive input sanitization middleware for API routes
 * Prevents XSS, SQL injection, NoSQL injection, and other injection attacks
 */

interface SanitizationOptions {
  allowHtml?: boolean;
  maxLength?: number;
  skipFields?: string[];
  customSanitizers?: Record<string, (value: unknown) => unknown>;
}

/**
 * Deep sanitize an object recursively
 */
export function deepSanitize(
  data: unknown,
  options: SanitizationOptions = {}
): unknown {
  const {
    allowHtml = false,
    maxLength = 10000,
    skipFields = [],
    customSanitizers = {},
  } = options;

  if (data === null || data === undefined) {
    return data;
  }

  // Handle strings
  if (typeof data === 'string') {
    let sanitized = data;
    
    // Apply HTML sanitization
    if (!allowHtml) {
      sanitized = stripHtml(sanitized);
    } else {
      sanitized = sanitizeHtml(sanitized);
    }
    
    // Prevent SQL injection
    sanitized = sanitizeSqlInput(sanitized);
    
    // Truncate to prevent DoS
    sanitized = truncateString(sanitized, maxLength);
    
    return sanitized;
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return data.map(item => deepSanitize(item, options));
  }

  // Handle objects
  if (typeof data === 'object' && data !== null) {
    const sanitized: Record<string, unknown> = {};
    
    for (const [key, value] of Object.entries(data)) {
      // Skip fields that should not be sanitized
      if (skipFields.includes(key)) {
        sanitized[key] = value;
        continue;
      }
      
      // Apply custom sanitizer if available
      if (customSanitizers[key]) {
        sanitized[key] = customSanitizers[key](value);
        continue;
      }
      
      // Special handling for common fields
      if (key === 'email' && typeof value === 'string') {
        sanitized[key] = sanitizeEmail(value);
      } else if (key === 'url' && typeof value === 'string') {
        sanitized[key] = sanitizeUrlParam(value);
      } else {
        // Recursively sanitize nested objects
        sanitized[key] = deepSanitize(value, options);
      }
    }
    
    // Apply MongoDB sanitization to prevent NoSQL injection
    return sanitizeMongoQuery(sanitized);
  }

  // Return other types as-is (numbers, booleans, etc.)
  return data;
}

/**
 * Sanitize request body
 */
export async function sanitizeRequestBody(
  request: NextRequest,
  options: SanitizationOptions = {}
): Promise<unknown> {
  try {
    const body = await request.json();
    return deepSanitize(body, options);
  } catch {
    // If body is not JSON, return null
    return null;
  }
}

/**
 * Sanitize query parameters
 */
export function sanitizeQueryParams(
  searchParams: URLSearchParams,
  options: SanitizationOptions = {}
): Record<string, string> {
  const sanitized: Record<string, string> = {};
  
  searchParams.forEach((value, key) => {
    // Sanitize both key and value
    const safeKey = sanitizeUrlParam(key).substring(0, 100);
    const safeValue = deepSanitize(value, options) as string;
    sanitized[safeKey] = safeValue;
  });
  
  return sanitized;
}

/**
 * Sanitize path parameters
 */
export function sanitizePathParams(
  params: Record<string, string | string[]>,
  options: SanitizationOptions = {}
): Record<string, string | string[]> {
  const sanitized: Record<string, string | string[]> = {};
  
  for (const [key, value] of Object.entries(params)) {
    const safeKey = sanitizeUrlParam(key).substring(0, 100);
    
    if (Array.isArray(value)) {
      sanitized[safeKey] = value.map(v => deepSanitize(v, options) as string);
    } else {
      sanitized[safeKey] = deepSanitize(value, options) as string;
    }
  }
  
  return sanitized;
}

/**
 * Create sanitized API response with security headers
 */
export function createSecureResponse(
  data: unknown,
  status: number = 200,
  options: SanitizationOptions = {}
): NextResponse {
  // Sanitize response data to prevent XSS in client
  const sanitizedData = deepSanitize(data, { ...options, allowHtml: false });
  
  const response = NextResponse.json(sanitizedData, { status });
  
  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';"
  );
  
  return response;
}

/**
 * Middleware wrapper for API routes with automatic sanitization
 */
export function withSanitization(
  handler: (
    request: NextRequest,
    context: { params: Record<string, string | string[]> }
  ) => Promise<NextResponse>,
  options: SanitizationOptions = {}
) {
  return async (
    request: NextRequest,
    context: { params: Record<string, string | string[]> }
  ): Promise<NextResponse> => {
    try {
      // Sanitize path parameters
      const sanitizedParams = sanitizePathParams(context.params, options);
      
      // Sanitize query parameters
      const { searchParams } = new URL(request.url);
      const sanitizedQuery = sanitizeQueryParams(searchParams, options);
      
      // Create sanitized request object
      const sanitizedRequest = new Proxy(request, {
        get(target, prop) {
          if (prop === 'json') {
            return async () => sanitizeRequestBody(target, options);
          }
          if (prop === 'nextUrl') {
            const url = target.nextUrl.clone();
            // Replace search params with sanitized ones
            url.search = new URLSearchParams(sanitizedQuery).toString();
            return url;
          }
          return target[prop as keyof NextRequest];
        },
      });
      
      // Call the handler with sanitized inputs
      const response = await handler(sanitizedRequest, {
        params: sanitizedParams,
      });
      
      // Ensure response has security headers
      if (!response.headers.has('X-Content-Type-Options')) {
        response.headers.set('X-Content-Type-Options', 'nosniff');
      }
      if (!response.headers.has('X-Frame-Options')) {
        response.headers.set('X-Frame-Options', 'DENY');
      }
      if (!response.headers.has('X-XSS-Protection')) {
        response.headers.set('X-XSS-Protection', '1; mode=block');
      }
      
      return response;
    } catch (error) {
      console.error('Sanitization middleware error:', error);
      return createSecureResponse(
        { error: 'Invalid request data' },
        400
      );
    }
  };
}

/**
 * Validate and sanitize pagination parameters
 */
export function sanitizePagination(params: {
  page?: string | number;
  limit?: string | number;
  cursor?: string;
}): {
  page: number;
  limit: number;
  cursor?: string;
} {
  const page = Math.max(1, parseInt(String(params.page || 1), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(params.limit || 20), 10) || 20));
  const cursor = params.cursor ? sanitizeUrlParam(params.cursor) : undefined;
  
  return { page, limit, cursor };
}

/**
 * Sanitize data before database operations
 */
export function sanitizeForDb(data: unknown): unknown {
  return sanitizeForDatabase(data);
}

/**
 * Create a sanitized error response
 */
export function createErrorResponse(
  message: string,
  status: number = 500,
  details?: unknown
): NextResponse {
  const sanitizedMessage = stripHtml(truncateString(message, 500));
  const sanitizedDetails = details ? deepSanitize(details) : undefined;
  
  return createSecureResponse(
    {
      error: sanitizedMessage,
      ...(sanitizedDetails && { details: sanitizedDetails }),
    },
    status
  );
}