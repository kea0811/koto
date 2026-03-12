import { NextRequest, NextResponse } from 'next/server';
import { validateApiKey, hasPermission, checkRateLimit } from '@/lib/utils/api-key';
import { ApiKeyPermission } from '@/lib/types/api-key';

export interface ApiKeySession {
  userId: string;
  permissions: ApiKeyPermission[];
  projectId?: string;
}

/**
 * Middleware to authenticate requests using API keys
 * Can be used alongside or instead of regular auth
 */
export async function requireApiKey(
  request: NextRequest,
  requiredPermission?: ApiKeyPermission
): Promise<ApiKeySession | NextResponse> {
  try {
    // Extract API key from headers
    const apiKey = extractApiKey(request);
    
    if (!apiKey) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'API key required',
          message: 'Please provide an API key in the Authorization header or X-API-Key header'
        },
        { status: 401 }
      );
    }

    // Validate the API key
    const validation = await validateApiKey(apiKey);
    
    if (!validation.isValid) {
      return NextResponse.json(
        { 
          success: false, 
          error: validation.error || 'Invalid API key',
          message: 'The provided API key is invalid or has been revoked'
        },
        { status: 401 }
      );
    }

    // Check required permission
    if (requiredPermission && validation.permissions) {
      if (!hasPermission(validation.permissions, requiredPermission)) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Insufficient permissions',
            message: `This operation requires the ${requiredPermission} permission`
          },
          { status: 403 }
        );
      }
    }

    // Return the session data
    return {
      userId: validation.userId!,
      permissions: validation.permissions!,
      projectId: validation.projectId
    };
  } catch (error) {
    console.error('API key authentication error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Authentication failed',
        message: 'An error occurred while validating your API key'
      },
      { status: 500 }
    );
  }
}

/**
 * Optional API key authentication - allows both API key and session auth
 */
export async function optionalApiKey(
  request: NextRequest
): Promise<ApiKeySession | null> {
  try {
    const apiKey = extractApiKey(request);
    
    if (!apiKey) {
      return null;
    }

    const validation = await validateApiKey(apiKey);
    
    if (!validation.isValid) {
      return null;
    }

    return {
      userId: validation.userId!,
      permissions: validation.permissions!,
      projectId: validation.projectId
    };
  } catch (error) {
    console.error('Optional API key authentication error:', error);
    return null;
  }
}

/**
 * Extract API key from request headers
 * Supports both Authorization: Bearer and X-API-Key headers
 */
function extractApiKey(request: NextRequest): string | null {
  // Check Authorization header (Bearer token format)
  const authHeader = request.headers.get('authorization');
  if (authHeader) {
    const parts = authHeader.split(' ');
    if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
      return parts[1];
    }
  }

  // Check X-API-Key header
  const apiKeyHeader = request.headers.get('x-api-key');
  if (apiKeyHeader) {
    return apiKeyHeader;
  }

  // Check query parameter as fallback (not recommended for production)
  const { searchParams } = new URL(request.url);
  const queryApiKey = searchParams.get('api_key');
  if (queryApiKey) {
    return queryApiKey;
  }

  return null;
}

/**
 * Middleware to check both session and API key authentication
 * Prefers session auth if available, falls back to API key
 */
export async function requireAuthOrApiKey(
  request: NextRequest,
  requiredPermission?: ApiKeyPermission
) {
  // First try to get session from regular auth
  const { createClient } = await import('@/lib/supabase/server');
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (session && session.user) {
    // User is authenticated via session
    return {
      userId: session.user.id,
      email: session.user.email,
      isSessionAuth: true
    };
  }

  // Fall back to API key authentication
  const apiKeyAuth = await requireApiKey(request, requiredPermission);
  
  if (apiKeyAuth instanceof NextResponse) {
    return apiKeyAuth; // Return error response
  }

  return {
    ...apiKeyAuth,
    isApiKeyAuth: true
  };
}

/**
 * Rate limiting middleware for API key requests
 */
export async function withApiKeyRateLimit(
  request: NextRequest,
  apiKeyId: string
): Promise<NextResponse | null> {
  const { allowed, resetAt } = await checkRateLimit(apiKeyId);
  
  if (!allowed) {
    const retryAfter = resetAt ? Math.ceil((resetAt.getTime() - Date.now()) / 1000) : 60;
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Rate limit exceeded',
        message: `Too many requests. Please try again in ${retryAfter} seconds.`,
        retryAfter
      },
      { 
        status: 429,
        headers: {
          'Retry-After': retryAfter.toString(),
          'X-RateLimit-Reset': resetAt ? resetAt.toISOString() : new Date(Date.now() + retryAfter * 1000).toISOString()
        }
      }
    );
  }

  return null; // Request is within rate limits
}