import { NextRequest } from 'next/server';

// File upload configuration
export const UPLOAD_CONFIG = {
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedMimeTypes: {
    json: ['application/json'],
    csv: ['text/csv', 'application/csv'],
    xml: ['text/xml', 'application/xml'],
    yaml: ['text/yaml', 'application/x-yaml', 'application/yaml'],
    po: ['text/x-po', 'application/x-po'],
    properties: ['text/plain', 'application/x-java-properties'],
  },
  allowedExtensions: ['json', 'csv', 'xml', 'yaml', 'yml', 'po', 'properties'],
  dangerousExtensions: ['exe', 'bat', 'cmd', 'sh', 'ps1', 'vbs', 'js', 'jar', 'com', 'scr', 'app'],
  maxFilenameLength: 255,
};

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedFilename?: string;
}

/**
 * Validates uploaded file for security
 */
export function validateUploadedFile(
  file: File | Blob,
  options: {
    allowedTypes?: string[];
    maxSize?: number;
  } = {}
): FileValidationResult {
  const { 
    allowedTypes = Object.keys(UPLOAD_CONFIG.allowedMimeTypes),
    maxSize = UPLOAD_CONFIG.maxFileSize 
  } = options;

  // Check file size
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File size exceeds maximum allowed size of ${maxSize / 1024 / 1024}MB`,
    };
  }

  // Check if file is empty
  if (file.size === 0) {
    return {
      valid: false,
      error: 'File is empty',
    };
  }

  // Get file extension
  const filename = (file as File).name || 'unknown';
  const extension = filename.split('.').pop()?.toLowerCase() || '';

  // Check for dangerous extensions
  if (UPLOAD_CONFIG.dangerousExtensions.includes(extension)) {
    return {
      valid: false,
      error: 'File type not allowed for security reasons',
    };
  }

  // Check allowed extensions
  if (!UPLOAD_CONFIG.allowedExtensions.includes(extension)) {
    return {
      valid: false,
      error: `File type .${extension} is not supported. Allowed types: ${UPLOAD_CONFIG.allowedExtensions.join(', ')}`,
    };
  }

  // Validate MIME type
  const mimeType = file.type.toLowerCase();
  const expectedMimeTypes = allowedTypes.flatMap(type => 
    UPLOAD_CONFIG.allowedMimeTypes[type as keyof typeof UPLOAD_CONFIG.allowedMimeTypes] || []
  );

  if (mimeType && !expectedMimeTypes.includes(mimeType)) {
    // Some browsers don't set MIME type correctly, so this is a warning, not an error
    console.warn(`MIME type ${mimeType} doesn't match expected types for .${extension}`);
  }

  // Sanitize filename
  const sanitizedFilename = sanitizeFilename(filename);

  return {
    valid: true,
    sanitizedFilename,
  };
}

/**
 * Sanitizes filename for safe storage
 */
export function sanitizeFilename(filename: string): string {
  // Remove path components
  const baseName = filename.split(/[/\\]/).pop() || '';
  
  // Remove dangerous characters and limit length
  let sanitized = baseName
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace special chars with underscore
    .replace(/\.{2,}/g, '_') // Replace multiple dots
    .replace(/^\./, '_') // Replace leading dot
    .substring(0, UPLOAD_CONFIG.maxFilenameLength);

  // Ensure filename has an extension
  if (!sanitized.includes('.')) {
    sanitized += '.txt';
  }

  // Add timestamp to prevent collisions
  const timestamp = Date.now();
  const parts = sanitized.split('.');
  const ext = parts.pop();
  const name = parts.join('.');
  
  return `${name}_${timestamp}.${ext}`;
}

/**
 * Validates file content for common injection attacks
 */
export async function validateFileContent(
  file: File,
  type: string
): Promise<{ valid: boolean; error?: string }> {
  try {
    const content = await file.text();

    // Check for common injection patterns
    const injectionPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, // Script tags
      /javascript:/gi, // JavaScript protocol
      /on\w+\s*=/gi, // Event handlers
      /<iframe/gi, // Iframes
      /<object/gi, // Objects
      /<embed/gi, // Embeds
    ];

    for (const pattern of injectionPatterns) {
      if (pattern.test(content)) {
        return {
          valid: false,
          error: 'File contains potentially malicious content',
        };
      }
    }

    // Type-specific validation
    switch (type) {
      case 'json':
        try {
          JSON.parse(content);
        } catch {
          return {
            valid: false,
            error: 'Invalid JSON format',
          };
        }
        break;

      case 'csv':
        // Basic CSV validation
        if (!content.includes(',') && !content.includes('\t') && !content.includes('|')) {
          return {
            valid: false,
            error: 'File does not appear to be a valid CSV',
          };
        }
        break;

      case 'xml':
        // Basic XML validation
        if (!content.trim().startsWith('<?xml') && !content.includes('<')) {
          return {
            valid: false,
            error: 'File does not appear to be valid XML',
          };
        }
        break;

      case 'yaml':
      case 'yml':
        // Basic YAML validation
        if (content.includes('\t')) {
          return {
            valid: false,
            error: 'YAML files should not contain tabs',
          };
        }
        break;
    }

    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      error: 'Failed to read file content',
    };
  }
}

/**
 * Creates a secure file upload handler
 */
export async function handleSecureFileUpload(
  request: NextRequest,
  options: {
    allowedTypes?: string[];
    maxSize?: number;
    requireAuth?: boolean;
  } = {}
): Promise<{ success: boolean; error?: string; file?: File }> {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return {
        success: false,
        error: 'No file provided',
      };
    }

    // Validate file
    const validation = validateUploadedFile(file, options);
    if (!validation.valid) {
      return {
        success: false,
        error: validation.error,
      };
    }

    // Validate file content
    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    const contentValidation = await validateFileContent(file, extension);
    if (!contentValidation.valid) {
      return {
        success: false,
        error: contentValidation.error,
      };
    }

    return {
      success: true,
      file,
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to process uploaded file',
    };
  }
}

/**
 * Generates a secure download token
 */
export function generateDownloadToken(
  userId: string,
  fileId: string,
  expiresIn: number = 3600000 // 1 hour
): string {
  const expires = Date.now() + expiresIn;
  const data = `${userId}:${fileId}:${expires}`;
  
  // In production, use proper JWT or encrypted tokens
  // This is a simplified version
  return Buffer.from(data).toString('base64url');
}

/**
 * Validates a download token
 */
export function validateDownloadToken(token: string): {
  valid: boolean;
  userId?: string;
  fileId?: string;
} {
  try {
    const decoded = Buffer.from(token, 'base64url').toString();
    const [userId, fileId, expires] = decoded.split(':');
    
    if (Date.now() > parseInt(expires)) {
      return { valid: false };
    }
    
    return {
      valid: true,
      userId,
      fileId,
    };
  } catch {
    return { valid: false };
  }
}