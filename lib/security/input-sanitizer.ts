import DOMPurify from 'isomorphic-dompurify';

// Sanitize HTML content to prevent XSS attacks
export function sanitizeHtml(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'br', 'p', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  });
}

// Remove all HTML tags
export function stripHtml(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [] });
}

// Sanitize file names
export function sanitizeFileName(fileName: string): string {
  // Remove any path components
  const baseName = fileName.split(/[/\\]/).pop() || '';
  
  // Remove dangerous characters
  const sanitized = baseName
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '_')
    .replace(/^\./, '_');
  
  // Limit length
  const maxLength = 255;
  if (sanitized.length > maxLength) {
    const extension = sanitized.split('.').pop() || '';
    const nameWithoutExt = sanitized.substring(0, sanitized.lastIndexOf('.'));
    const truncatedName = nameWithoutExt.substring(0, maxLength - extension.length - 1);
    return `${truncatedName}.${extension}`;
  }
  
  return sanitized || 'unnamed_file';
}

// Sanitize MongoDB query parameters to prevent NoSQL injection
export function sanitizeMongoQuery(input: unknown): unknown {
  if (input === null || input === undefined) {
    return input;
  }
  
  if (typeof input === 'string') {
    // Remove MongoDB operators
    return input.replace(/[$]/g, '');
  }
  
  if (Array.isArray(input)) {
    return input.map(sanitizeMongoQuery);
  }
  
  if (typeof input === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input)) {
      // Remove keys that start with $ (MongoDB operators)
      if (!key.startsWith('$')) {
        sanitized[key] = sanitizeMongoQuery(value);
      }
    }
    return sanitized;
  }
  
  return input;
}

// Sanitize SQL-like inputs (for use with ORMs)
export function sanitizeSqlInput(input: string): string {
  // Basic SQL injection prevention
  return input
    .replace(/['";\\]/g, '') // Remove quotes and escape characters
    .replace(/--/g, '') // Remove SQL comments
    .replace(/\/\*/g, '') // Remove multi-line comments
    .replace(/\*\//g, '')
    .replace(/\b(DROP|DELETE|INSERT|UPDATE|ALTER|CREATE|EXEC|EXECUTE)\b/gi, '');
}

// Sanitize URL parameters
export function sanitizeUrlParam(param: string): string {
  // URL encode special characters
  return encodeURIComponent(param)
    .replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

// Validate and sanitize email
export function sanitizeEmail(email: string): string | null {
  const trimmed = email.trim().toLowerCase();
  const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  
  if (!emailRegex.test(trimmed)) {
    return null;
  }
  
  return trimmed;
}

// Sanitize phone numbers
export function sanitizePhoneNumber(phone: string): string {
  // Remove all non-digit characters
  return phone.replace(/\D/g, '');
}

// Sanitize and validate URLs
export function sanitizeUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    
    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return null;
    }
    
    // Prevent JavaScript URLs
    if (url.toLowerCase().includes('javascript:')) {
      return null;
    }
    
    return parsed.toString();
  } catch {
    return null;
  }
}

// Validate file upload
export interface FileValidationOptions {
  maxSize?: number; // in bytes
  allowedTypes?: string[]; // MIME types
  allowedExtensions?: string[]; // file extensions
}

export function validateFile(
  file: File,
  options: FileValidationOptions = {}
): { valid: boolean; error?: string } {
  const {
    maxSize = 10 * 1024 * 1024, // 10MB default
    allowedTypes = [],
    allowedExtensions = [],
  } = options;
  
  // Check file size
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File size exceeds maximum allowed size of ${maxSize / 1024 / 1024}MB`,
    };
  }
  
  // Check MIME type
  if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type ${file.type} is not allowed`,
    };
  }
  
  // Check file extension
  if (allowedExtensions.length > 0) {
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !allowedExtensions.includes(extension)) {
      return {
        valid: false,
        error: `File extension .${extension} is not allowed`,
      };
    }
  }
  
  // Additional security checks
  const dangerousExtensions = ['exe', 'bat', 'cmd', 'sh', 'ps1', 'vbs', 'js', 'jar'];
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  if (fileExtension && dangerousExtensions.includes(fileExtension)) {
    return {
      valid: false,
      error: 'Potentially dangerous file type',
    };
  }
  
  return { valid: true };
}

// Truncate string to prevent DOS attacks
export function truncateString(str: string, maxLength: number = 1000): string {
  if (str.length <= maxLength) {
    return str;
  }
  return str.substring(0, maxLength) + '...';
}

// Create a safe object for database storage
export function sanitizeForDatabase(obj: unknown): unknown {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (typeof obj === 'string') {
    return stripHtml(truncateString(obj, 10000));
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForDatabase);
  }
  
  if (typeof obj === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      // Sanitize the key as well
      const safeKey = key.replace(/[^a-zA-Z0-9_]/g, '_').substring(0, 100);
      sanitized[safeKey] = sanitizeForDatabase(value);
    }
    return sanitized;
  }
  
  return obj;
}