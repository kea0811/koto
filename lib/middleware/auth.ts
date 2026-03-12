import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { syncUserToMongoDB } from './sync-user';
import { requireBearerAuth, optionalBearerAuth } from './bearer-auth';

export async function requireAuth(request: NextRequest) {
  // Check if there's a Bearer token
  const authHeader = request.headers.get('authorization');
  const hasBearer = authHeader && authHeader.toLowerCase().startsWith('bearer ');
  
  if (hasBearer) {
    // Try Bearer token authentication
    const bearerAuth = await requireBearerAuth(request);
    
    // If Bearer auth succeeds, return it
    if (!(bearerAuth instanceof NextResponse)) {
      return bearerAuth;
    }
    
    // Bearer token was provided but invalid
    return bearerAuth;
  }
  
  // No Bearer token, use cookie-based auth
  const supabase = await createClient();
  
  // Check if there's a session cookie
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  
  if (sessionError || !session) {
    return NextResponse.json(
      { 
        success: false, 
        error: 'Authentication required',
        message: 'Please sign in to continue'
      },
      { status: 401 }
    );
  }
  
  // Verify the session by getting the authenticated user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  
  if (userError || !user) {
    return NextResponse.json(
      { 
        success: false, 
        error: 'Session invalid',
        message: 'Your session has expired. Please sign in again.'
      },
      { status: 401 }
    );
  }
  
  // Sync user to MongoDB to ensure they exist in our database
  await syncUserToMongoDB(user.id);
  
  // Return the verified session with the authenticated user
  return { ...session, user };
}

export async function requireRole(request: NextRequest, requiredRole: string) {
  const session = await requireAuth(request);
  
  if (session instanceof NextResponse) {
    return session;
  }
  
  const userRole = session.user?.user_metadata?.role;
  
  if (userRole !== requiredRole) {
    return NextResponse.json(
      { success: false, error: 'Insufficient permissions' },
      { status: 403 }
    );
  }
  
  return session;
}

export async function optionalAuth(request: NextRequest) {
  // First try Bearer token authentication
  const bearerAuth = await optionalBearerAuth(request);
  
  if (bearerAuth) {
    return bearerAuth;
  }
  
  // Fall back to cookie-based auth for backward compatibility
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return null;
  }
  
  // Verify the session if it exists
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return null;
  }
  
  return { ...session, user };
}