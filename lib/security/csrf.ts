import { NextRequest } from 'next/server';

// Environment variable validation
const CSRF_SECRET = process.env.CSRF_SECRET;
if (!CSRF_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('CSRF_SECRET environment variable is required in production');
}

const SECRET = CSRF_SECRET || 'dev-csrf-secret-only-for-development';

/**
 * Convert string to ArrayBuffer for Web Crypto API
 */
function stringToArrayBuffer(str: string): ArrayBuffer {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

/**
 * Convert ArrayBuffer to hex string
 */
function arrayBufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Generate random bytes using Web Crypto API
 */
function generateRandomBytes(length: number): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return arrayBufferToHex(array.buffer);
}

/**
 * Create HMAC using Web Crypto API
 */
async function createHmac(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    stringToArrayBuffer(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    stringToArrayBuffer(data)
  );
  
  return arrayBufferToHex(signature);
}

/**
 * Constant time comparison to prevent timing attacks
 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Generate a cryptographically secure CSRF token
 */
export async function generateCSRFToken(): Promise<string> {
  const timestamp = Date.now();
  const randomBytes = generateRandomBytes(32);
  const data = `${timestamp}.${randomBytes}`;
  
  const signature = await createHmac(data, SECRET);
  
  return `${data}.${signature}`;
}

/**
 * Verify a CSRF token
 */
export async function verifyCSRFToken(token: string): Promise<boolean> {
  if (!token) return false;
  
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  
  const [timestamp, random, signature] = parts;
  
  // Check token age (24 hours)
  const tokenAge = Date.now() - parseInt(timestamp);
  if (tokenAge > 24 * 60 * 60 * 1000) return false;
  
  // Verify signature
  const data = `${timestamp}.${random}`;
  const expectedSignature = await createHmac(data, SECRET);
  
  // Constant time comparison to prevent timing attacks
  return timingSafeEqual(signature, expectedSignature);
}

/**
 * Extract CSRF token from request
 */
export function getCSRFToken(request: NextRequest): string | null {
  // Check header first (for AJAX requests)
  const headerToken = request.headers.get('x-csrf-token');
  if (headerToken) return headerToken;
  
  // Check cookie
  const cookieToken = request.cookies.get('csrf-token')?.value;
  if (cookieToken) return cookieToken;
  
  return null;
}

/**
 * Validate CSRF token from request
 */
export async function validateCSRFToken(request: NextRequest): Promise<boolean> {
  // Skip CSRF for safe methods
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    return true;
  }
  
  const token = getCSRFToken(request);
  if (!token) return false;
  
  return verifyCSRFToken(token);
}