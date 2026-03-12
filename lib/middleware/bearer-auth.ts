import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { syncUserToMongoDB } from './sync-user';

/**
 * Extract Bearer token from Authorization header
 */
function extractBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader) {
    return null;
  }
  
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null;
  }
  
  return parts[1];
}

/**
 * Verify Bearer token and return user session
 * This uses Supabase's JWT verification under the hood
 */
export async function verifyBearerToken(token: string) {
  try {
    const supabase = await createClient();
    
    // Set the access token in Supabase client
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return { success: false, error: error?.message || 'Invalid token' };
    }
    
    // Sync user to MongoDB
    await syncUserToMongoDB(user.id);
    
    return {
      success: true,
      user,
      // Return the token so it can be used in responses
      accessToken: token
    };
  } catch (error) {
    console.error('Token verification error:', error);
    return { success: false, error: 'Token verification failed' };
  }
}

/**
 * Main Bearer token authentication middleware
 * Requires valid Bearer token in Authorization header
 */
export async function requireBearerAuth(request: NextRequest) {
  // Extract Bearer token
  const token = extractBearerToken(request);
  
  if (!token) {
    return NextResponse.json(
      { 
        success: false, 
        error: 'Authentication required',
        message: 'Please provide a Bearer token in the Authorization header'
      },
      { status: 401 }
    );
  }
  
  // Verify the token
  const verification = await verifyBearerToken(token);
  
  if (!verification.success) {
    return NextResponse.json(
      { 
        success: false, 
        error: 'Invalid token',
        message: verification.error || 'The provided token is invalid or expired'
      },
      { status: 401 }
    );
  }
  
  // Return the authenticated user
  return {
    user: verification.user,
    accessToken: verification.accessToken
  };
}

/**
 * Optional Bearer token authentication
 * Returns null if no token provided, but doesn't error
 */
export async function optionalBearerAuth(request: NextRequest) {
  const token = extractBearerToken(request);
  
  if (!token) {
    return null;
  }
  
  const verification = await verifyBearerToken(token);
  
  if (!verification.success) {
    return null;
  }
  
  return {
    user: verification.user,
    accessToken: verification.accessToken
  };
}

/**
 * Refresh token handler
 * Takes a refresh token and returns new access token
 */
export async function refreshAccessToken(refreshToken: string) {
  try {
    const supabase = await createClient();
    
    // Use Supabase's built-in refresh token mechanism
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken
    });
    
    if (error || !data.session) {
      return {
        success: false,
        error: error?.message || 'Failed to refresh token'
      };
    }
    
    return {
      success: true,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresIn: data.session.expires_in,
      expiresAt: data.session.expires_at
    };
  } catch (error) {
    console.error('Token refresh error:', error);
    return {
      success: false,
      error: 'Token refresh failed'
    };
  }
}