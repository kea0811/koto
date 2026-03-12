import { z } from 'zod';

// Language code validation (ISO 639-1 or ISO 639-2)
export const languageCodeSchema = z.string()
  .min(2, 'Language code must be at least 2 characters')
  .max(5, 'Language code must be at most 5 characters')
  .regex(/^[a-z]{2,3}(-[A-Z]{2})?$/, 'Invalid language code format (e.g., "en", "en-US", "fra")')
  .transform(val => val.toLowerCase());

// Create language schema
export const createLanguageSchema = z.object({
  code: languageCodeSchema,
  name: z.string()
    .min(1, 'Language name is required')
    .max(100, 'Language name must be less than 100 characters')
    .regex(/^[a-zA-Z\s\-'()]+$/, 'Language name contains invalid characters'),
  nativeName: z.string()
    .min(1, 'Native name is required')
    .max(100, 'Native name must be less than 100 characters'),
  flag: z.string()
    .url('Flag must be a valid URL')
    .max(500, 'Flag URL must be less than 500 characters')
    .regex(/^https?:\/\//, 'Flag URL must use HTTP or HTTPS')
    .optional(),
  direction: z.enum(['ltr', 'rtl']).default('ltr'),
  enabled: z.boolean().default(false),
});

// Update languages schema
export const updateLanguagesSchema = z.object({
  languages: z.array(languageCodeSchema)
    .min(1, 'At least one language must be specified')
    .max(100, 'Cannot update more than 100 languages at once'),
  action: z.enum(['enable', 'disable'], {
    errorMap: () => ({ message: 'Action must be either "enable" or "disable"' }),
  }),
});

// Query parameters schema
export const languageQuerySchema = z.object({
  enabled: z.enum(['true', 'false']).optional(),
  limit: z.string()
    .regex(/^\d+$/, 'Limit must be a number')
    .transform(Number)
    .pipe(z.number().min(1).max(100))
    .optional(),
  offset: z.string()
    .regex(/^\d+$/, 'Offset must be a number')
    .transform(Number)
    .pipe(z.number().min(0))
    .optional(),
});

export type CreateLanguageInput = z.infer<typeof createLanguageSchema>;
export type UpdateLanguagesInput = z.infer<typeof updateLanguagesSchema>;
export type LanguageQueryParams = z.infer<typeof languageQuerySchema>;