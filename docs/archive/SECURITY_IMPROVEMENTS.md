# Security Improvements Implementation Guide

This document provides implementation examples for the critical security improvements identified in the code review.

## 1. Secured API Route Example

Replace your current API routes with this secured version:

```typescript
// app/api/languages/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware/auth';
import { withRateLimit } from '@/lib/middleware/rate-limit';
import { z } from 'zod';
import { sanitizeMongoQuery } from '@/lib/security/input-sanitizer';
import connectDB from '@/lib/mongodb';
import Language from '@/models/Language';

// Input validation schema
const createLanguageSchema = z.object({
  code: z.string().min(2).max(5).regex(/^[a-z]{2,3}(-[A-Z]{2})?$/),
  name: z.string().min(1).max(100),
  nativeName: z.string().min(1).max(100),
  flag: z.string().url().max(500),
  direction: z.enum(['ltr', 'rtl']).default('ltr'),
  enabled: z.boolean().default(false),
});

export async function GET(request: NextRequest) {
  return withRateLimit(request, async (req) => {
    // Optional authentication for read operations
    const session = await requireAuth(req);
    
    if (session instanceof NextResponse) {
      // User not authenticated but we allow public read
      // You can change this to require auth if needed
    }
    
    try {
      await connectDB();
      
      const { searchParams } = new URL(req.url);
      const enabled = searchParams.get('enabled');
      
      const query = enabled !== null 
        ? { enabled: enabled === 'true' } 
        : {};
      
      // Sanitize query to prevent NoSQL injection
      const safeQuery = sanitizeMongoQuery(query);
      
      const languages = await Language.find(safeQuery)
        .sort({ name: 1 })
        .select('-__v')
        .lean();
      
      return NextResponse.json({
        success: true,
        data: languages,
      });
    } catch (error) {
      console.error('Error fetching languages:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch languages' },
        { status: 500 }
      );
    }
  }, { type: 'api' });
}

export async function POST(request: NextRequest) {
  return withRateLimit(request, async (req) => {
    // Require authentication for write operations
    const session = await requireAuth(req);
    
    if (session instanceof NextResponse) {
      return session; // Return 401 response
    }
    
    try {
      const body = await req.json();
      
      // Validate input
      const validatedData = createLanguageSchema.parse(body);
      
      await connectDB();
      
      // Check if language code already exists
      const existing = await Language.findOne({ 
        code: validatedData.code 
      });
      
      if (existing) {
        return NextResponse.json(
          { success: false, error: 'Language code already exists' },
          { status: 409 }
        );
      }
      
      // Create new language
      const language = await Language.create(validatedData);
      
      // Log the action for audit trail
      console.log(`User ${session.user.email} created language ${language.code}`);
      
      return NextResponse.json({
        success: true,
        data: language,
      }, { status: 201 });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { success: false, error: 'Invalid input', details: error.errors },
          { status: 400 }
        );
      }
      
      console.error('Error creating language:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to create language' },
        { status: 500 }
      );
    }
  }, { type: 'api' });
}
```

## 2. Improved Authentication Component

Replace your login page with this secured version:

```typescript
// app/(auth)/login/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { loginSchema, type LoginInput } from '@/lib/validation/auth-schemas';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutTime, setLockoutTime] = useState<Date | null>(null);
  
  const supabase = createClient();
  
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });
  
  // Check for account lockout
  useEffect(() => {
    const checkLockout = () => {
      const lockoutData = localStorage.getItem('login_lockout');
      if (lockoutData) {
        const { time, attempts } = JSON.parse(lockoutData);
        const lockoutDate = new Date(time);
        const now = new Date();
        
        if (now < lockoutDate) {
          setIsLocked(true);
          setLockoutTime(lockoutDate);
          setFailedAttempts(attempts);
          
          // Set timer to unlock
          const timeout = setTimeout(() => {
            setIsLocked(false);
            setLockoutTime(null);
            localStorage.removeItem('login_lockout');
          }, lockoutDate.getTime() - now.getTime());
          
          return () => clearTimeout(timeout);
        } else {
          localStorage.removeItem('login_lockout');
        }
      }
    };
    
    checkLockout();
  }, []);
  
  const onSubmit = async (data: LoginInput) => {
    if (isLocked) {
      setError(`Account locked. Please try again after ${lockoutTime?.toLocaleTimeString()}`);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      
      if (authError) {
        // Increment failed attempts
        const newFailedAttempts = failedAttempts + 1;
        setFailedAttempts(newFailedAttempts);
        
        // Lock account after 5 failed attempts
        if (newFailedAttempts >= 5) {
          const lockoutUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
          localStorage.setItem('login_lockout', JSON.stringify({
            time: lockoutUntil.toISOString(),
            attempts: newFailedAttempts,
          }));
          setIsLocked(true);
          setLockoutTime(lockoutUntil);
          setError('Too many failed attempts. Account locked for 15 minutes.');
        } else {
          setError(`Invalid credentials. ${5 - newFailedAttempts} attempts remaining.`);
        }
        
        return;
      }
      
      // Clear failed attempts on successful login
      setFailedAttempts(0);
      localStorage.removeItem('login_lockout');
      
      // Set session duration based on remember me
      if (data.rememberMe) {
        // Extend session to 30 days
        await supabase.auth.updateUser({
          data: { session_duration: 30 * 24 * 60 * 60 },
        });
      }
      
      // Redirect to dashboard
      router.push('/dashboard');
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Sign in to your account
          </h2>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                {...register('email')}
                type="email"
                autoComplete="email"
                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Email address"
                disabled={isLoading || isLocked}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>
            
            <div className="relative">
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="appearance-none rounded-none relative block w-full px-3 py-2 pr-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                placeholder="Password"
                disabled={isLoading || isLocked}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                ) : (
                  <Eye className="h-5 w-5 text-gray-400" />
                )}
              </button>
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                {...register('rememberMe')}
                id="remember-me"
                type="checkbox"
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                disabled={isLoading || isLocked}
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                Remember me
              </label>
            </div>
            
            <div className="text-sm">
              <a href="/auth/forgot-password" className="font-medium text-indigo-600 hover:text-indigo-500">
                Forgot your password?
              </a>
            </div>
          </div>
          
          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            </div>
          )}
          
          <div>
            <button
              type="submit"
              disabled={isLoading || isLocked}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-5 w-5 mr-2" />
                  Signing in...
                </>
              ) : isLocked ? (
                'Account Locked'
              ) : (
                'Sign in'
              )}
            </button>
          </div>
          
          <div className="text-center">
            <span className="text-sm text-gray-600">
              Don't have an account?{' '}
              <a href="/auth/signup" className="font-medium text-indigo-600 hover:text-indigo-500">
                Sign up
              </a>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
```

## 3. Package.json Dependencies

Add these security-related dependencies:

```json
{
  "dependencies": {
    "isomorphic-dompurify": "^2.14.0",
    "react-hook-form": "^7.53.0",
    "@hookform/resolvers": "^3.9.0",
    "helmet": "^7.1.0",
    "express-rate-limit": "^7.4.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "speakeasy": "^2.0.0",
    "qrcode": "^1.5.4"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/speakeasy": "^2.0.10",
    "@types/qrcode": "^1.5.5"
  }
}
```

## 4. Environment Variables

Update your `.env.local` file:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# MongoDB
MONGODB_URI=mongodb://localhost:27017/koto

# Security
JWT_SECRET=your-super-secret-jwt-key-change-this
ENCRYPTION_KEY=your-32-character-encryption-key
CSRF_SECRET=your-csrf-secret

# Rate Limiting (for production with Redis/Upstash)
UPSTASH_REDIS_REST_URL=your-upstash-url
UPSTASH_REDIS_REST_TOKEN=your-upstash-token

# Session
SESSION_SECRET=your-session-secret
SESSION_MAX_AGE=86400

# Email (for password reset, 2FA)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 5. Middleware Configuration

Create a global middleware file:

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Define protected routes
const protectedRoutes = [
  '/dashboard',
  '/projects',
  '/settings',
  '/api/projects',
  '/api/translations',
];

// Define auth routes (accessible only when not logged in)
const authRoutes = ['/login', '/signup'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Check if route needs protection
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  // Add security headers
  const response = NextResponse.next();
  
  // Security headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';"
  );
  
  // Add CORS headers for API routes
  if (pathname.startsWith('/api')) {
    response.headers.set('Access-Control-Allow-Origin', process.env.NEXT_PUBLIC_APP_URL || '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
```

## Next Steps

1. Install the required dependencies
2. Implement the middleware and security utilities
3. Update all API routes to use the new security middleware
4. Update authentication components with improved validation
5. Test all security improvements thoroughly
6. Run security audit tools (npm audit, OWASP ZAP)
7. Set up monitoring and alerting for security events

Remember to test these implementations thoroughly in a development environment before deploying to production.