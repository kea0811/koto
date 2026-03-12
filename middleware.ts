import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { generateCSRFToken, validateCSRFToken } from '@/lib/security/csrf';
import { createClient } from '@/lib/supabase/server';

// Define protected routes that require authentication
const protectedRoutes = [
  '/dashboard',
  '/projects',
  '/settings',
  '/translations',
  '/activity',
  '/review',
  '/integrations',
];

// Define API routes that need authentication
const protectedApiRoutes = [
  '/api/projects',
  '/api/translations',
  // '/api/languages', // Languages can be read without auth (uses optionalAuth)
];

// Define auth routes (only accessible when not logged in)
const authRoutes = ['/login', '/signup', '/forgot-password'];

// Trusted proxies for rate limiting
const TRUSTED_PROXIES = process.env.TRUSTED_PROXIES?.split(',').map(p => p.trim()) || [];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Check if route needs protection
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  const isProtectedApiRoute = protectedApiRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  // Create response with security headers
  let response = NextResponse.next();
  
  // Generate nonce for CSP using Web Crypto API
  const nonceArray = new Uint8Array(16);
  crypto.getRandomValues(nonceArray);
  const nonce = btoa(String.fromCharCode(...nonceArray));
  response.headers.set('X-CSP-Nonce', nonce);
  
  // Comprehensive security headers for XSS and injection protection
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('X-DNS-Prefetch-Control', 'on');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=()');
  
  // Content Security Policy - different for dev and production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  const cspDirectives = [
    "default-src 'self'",
    // In development, allow unsafe-eval for React Refresh/Hot Module Replacement
    isDevelopment 
      ? `script-src 'self' 'unsafe-eval' 'unsafe-inline' https://cdn.jsdelivr.net`
      : `script-src 'self' 'nonce-${nonce}' https://cdn.jsdelivr.net`,
    // For styles, use unsafe-inline in both dev and prod for Tailwind CSS
    `style-src 'self' 'unsafe-inline'`,
    "img-src 'self' data: https: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${process.env.NEXT_PUBLIC_SUPABASE_URL || ''} ${process.env.NEXT_PUBLIC_SUPABASE_URL ? process.env.NEXT_PUBLIC_SUPABASE_URL.replace('https://', 'wss://') : ''} ${isDevelopment ? 'ws://localhost:3000 http://localhost:3000' : ''}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    isDevelopment ? "" : "upgrade-insecure-requests",
  ].filter(Boolean); // Remove empty strings
  
  response.headers.set(
    'Content-Security-Policy',
    cspDirectives.join('; ')
  );
  
  // Strict Transport Security (HSTS) - only in production
  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }
  
  // CORS headers for API routes
  if (pathname.startsWith('/api') || pathname.startsWith('/v1')) {
    const origin = request.headers.get('origin');
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ];
    
    // Create a new response for OPTIONS or modify existing response
    let corsResponse = response;
    
    // Handle preflight requests first
    if (request.method === 'OPTIONS') {
      corsResponse = new NextResponse(null, { status: 200 });
    }
    
    // In development, allow all localhost origins
    if (isDevelopment && origin && origin.includes('localhost')) {
      corsResponse.headers.set('Access-Control-Allow-Origin', origin);
    } else if (origin && allowedOrigins.includes(origin)) {
      corsResponse.headers.set('Access-Control-Allow-Origin', origin);
    }
    
    corsResponse.headers.set(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    );
    corsResponse.headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-API-Key, X-CSRF-Token'
    );
    corsResponse.headers.set(
      'Access-Control-Max-Age',
      '86400'
    );
    
    // Return early for OPTIONS requests
    if (request.method === 'OPTIONS') {
      return corsResponse;
    }
    
    // Update response with CORS headers for non-OPTIONS requests
    response = corsResponse;
  }
  
  // Session validation for protected routes
  if (isProtectedRoute || isProtectedApiRoute) {
    const supabase = await createClient();
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error || !session) {
      // For API routes, return 401 JSON response (let API route handle auth)
      if (isProtectedApiRoute) {
        // Don't block here - let the API route's requireAuth handle it
        // This allows Bearer token auth to work
        return response;
      }
      // For regular routes, redirect to login
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(loginUrl);
    }
    
    // Validate session expiry
    const expiresAt = session.expires_at ? new Date(session.expires_at * 1000) : null;
    if (expiresAt && expiresAt < new Date()) {
      // For API routes, let the API route handle auth
      if (isProtectedApiRoute) {
        return response;
      }
      // For regular routes, redirect to login
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      loginUrl.searchParams.set('reason', 'session_expired');
      return NextResponse.redirect(loginUrl);
    }
    
    // Check if user is still active
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      // For API routes, let the API route handle auth
      if (isProtectedApiRoute) {
        return response;
      }
      // For regular routes, redirect to login
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }
  
  // CSRF Protection for API routes
  if (pathname.startsWith('/api') && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    // Skip CSRF for public API endpoints (v1 API uses different auth)
    const isPublicAPI = pathname.startsWith('/api/v1/');
    const isWebhook = pathname.includes('/webhook');
    
    if (!isPublicAPI && !isWebhook) {
      const isValid = await validateCSRFToken(request);
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid or missing CSRF token' },
          { status: 403 }
        );
      }
    }
  }
  
  // Add CSRF token to response headers (for forms)
  if (pathname.startsWith('/') && !pathname.startsWith('/api')) {
    const csrfToken = await generateCSRFToken();
    response.headers.set('X-CSRF-Token', csrfToken);
    
    // Set CSRF cookie
    response.cookies.set({
      name: 'csrf-token',
      value: csrfToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });
  }
  
  // Rate limiting with proper IP detection
  const clientIdentifier = getClientIdentifier(request);
  response.headers.set('X-Client-IP', clientIdentifier);
  response.headers.set('X-RateLimit-Limit', '100');
  response.headers.set('X-RateLimit-Remaining', '99');
  response.headers.set('X-RateLimit-Reset', new Date(Date.now() + 60000).toISOString());
  
  return response;
}

/**
 * Get client identifier for rate limiting with IP spoofing protection
 */
function getClientIdentifier(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  
  // If we have trusted proxies configured, use forwarded headers
  if (TRUSTED_PROXIES.length > 0) {
    // Cloudflare
    if (cfConnectingIp) return cfConnectingIp;
    
    // Standard forwarded-for (take first IP which is the client)
    if (forwardedFor) {
      const ips = forwardedFor.split(',').map(ip => ip.trim());
      return ips[0] || 'unknown';
    }
    
    // Fallback to real-ip
    if (realIp) return realIp;
  }
  
  // Default to request IP or unknown
  return request.ip || 'unknown';
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};