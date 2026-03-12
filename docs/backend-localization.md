# Database-Driven Backend Localization for Koto

## Overview
A pure database-driven solution for backend message localization that allows dynamic updates without deployment.

## 1. Database Schema

### MongoDB Collection: `backend_messages`
```typescript
interface BackendMessage {
  _id: ObjectId;
  key: string;                    // "errors.unauthorized"
  translations: {
    [locale: string]: string;     // { en: "Unauthorized", es: "No autorizado" }
  };
  category: string;               // "errors" | "success" | "validation" | "email"
  description?: string;           // For admin UI context
  placeholders?: string[];        // ["userName", "count"] - for documentation
  created_at: Date;
  updated_at: Date;
  created_by?: string;            // User ID who created
  is_active: boolean;             // Soft delete support
}
```

## 2. Backend Translator Service

```typescript
// lib/services/backend-translator.service.ts
import { connectToDatabase } from '@/lib/mongodb';
import { CacheService } from '@/lib/cache/CacheService';

export class BackendTranslator {
  private static cache = CacheService.getInstance();
  private locale: string;
  
  constructor(locale: string = 'en') {
    this.locale = this.normalizeLocale(locale);
  }
  
  private normalizeLocale(locale: string): string {
    // Convert "en-US" to "en"
    return locale.toLowerCase().split('-')[0];
  }
  
  /**
   * Translate a message key
   */
  async t(key: string, params?: Record<string, any>): Promise<string> {
    try {
      // Try to get from cache first
      const cacheKey = `backend_msg:${this.locale}:${key}`;
      const message = await BackendTranslator.cache.get(
        cacheKey,
        async () => {
          const { db } = await connectToDatabase();
          const doc = await db.collection('backend_messages').findOne({ 
            key, 
            is_active: true 
          });
          
          if (!doc) {
            // If key doesn't exist, return the key itself for debugging
            console.warn(`Missing backend message: ${key}`);
            return null;
          }
          
          // Return translation for current locale or fallback to English
          return doc.translations[this.locale] || doc.translations['en'] || key;
        },
        300 // Cache for 5 minutes
      );
      
      if (!message) {
        return key; // Return key if not found
      }
      
      // Replace parameters if provided
      return this.interpolate(message, params);
    } catch (error) {
      console.error(`Translation error for key ${key}:`, error);
      return key; // Fallback to key on error
    }
  }
  
  /**
   * Get multiple translations at once (batch)
   */
  async tBatch(keys: string[]): Promise<Record<string, string>> {
    const { db } = await connectToDatabase();
    const messages = await db.collection('backend_messages')
      .find({ 
        key: { $in: keys },
        is_active: true 
      })
      .toArray();
    
    const result: Record<string, string> = {};
    
    for (const key of keys) {
      const doc = messages.find(m => m.key === key);
      if (doc) {
        result[key] = doc.translations[this.locale] || doc.translations['en'] || key;
      } else {
        result[key] = key;
      }
    }
    
    return result;
  }
  
  /**
   * Replace placeholders in message
   */
  private interpolate(message: string, params?: Record<string, any>): string {
    if (!params) return message;
    
    let result = message;
    Object.entries(params).forEach(([key, value]) => {
      // Support both {key} and {{key}} syntax
      result = result
        .replace(new RegExp(`\\{${key}\\}`, 'g'), String(value))
        .replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value));
    });
    
    return result;
  }
  
  /**
   * Preload all messages for a category (for performance)
   */
  async preloadCategory(category: string): Promise<void> {
    const { db } = await connectToDatabase();
    const messages = await db.collection('backend_messages')
      .find({ 
        category,
        is_active: true 
      })
      .toArray();
    
    // Cache all messages
    for (const doc of messages) {
      const cacheKey = `backend_msg:${this.locale}:${doc.key}`;
      const translation = doc.translations[this.locale] || doc.translations['en'];
      if (translation) {
        await BackendTranslator.cache.set(cacheKey, translation, 300);
      }
    }
  }
}
```

## 3. Language Detection Utility

```typescript
// lib/utils/detect-language.ts
import { NextRequest } from 'next/server';

export async function detectLanguage(
  req: NextRequest,
  userId?: string
): Promise<string> {
  // 1. Check query parameter first (highest priority for explicit override)
  const { searchParams } = new URL(req.url);
  const langParam = searchParams.get('lang') || searchParams.get('locale');
  if (langParam) {
    return normalizeLocale(langParam);
  }
  
  // 2. Check Accept-Language header
  const acceptLanguage = req.headers.get('accept-language');
  if (acceptLanguage) {
    const preferred = acceptLanguage.split(',')[0].split(';')[0];
    return normalizeLocale(preferred);
  }
  
  // 3. Check user preference from database
  if (userId) {
    const { db } = await connectToDatabase();
    const user = await db.collection('users').findOne({ id: userId });
    if (user?.preferred_language) {
      return user.preferred_language;
    }
  }
  
  // 4. Default to English
  return 'en';
}

function normalizeLocale(locale: string): string {
  // Convert "en-US" to "en"
  const normalized = locale.toLowerCase().split('-')[0];
  
  // List of supported languages
  const supported = ['en', 'es', 'fr', 'de', 'zh', 'ja', 'pt', 'ar'];
  
  return supported.includes(normalized) ? normalized : 'en';
}
```

## 4. Response Helpers

```typescript
// lib/utils/api-response.ts
import { NextRequest, NextResponse } from 'next/server';
import { BackendTranslator } from '@/lib/services/backend-translator.service';
import { detectLanguage } from './detect-language';

/**
 * Create a localized error response
 */
export async function localizedError(
  req: NextRequest,
  messageKey: string,
  status: number = 400,
  params?: Record<string, any>,
  userId?: string
): Promise<NextResponse> {
  const locale = await detectLanguage(req, userId);
  const translator = new BackendTranslator(locale);
  const message = await translator.t(messageKey, params);
  
  return NextResponse.json(
    {
      success: false,
      error: message,
      error_code: messageKey,
      locale
    },
    { 
      status,
      headers: {
        'Content-Language': locale
      }
    }
  );
}

/**
 * Create a localized success response
 */
export async function localizedSuccess(
  req: NextRequest,
  data: any,
  messageKey?: string,
  params?: Record<string, any>,
  userId?: string
): Promise<NextResponse> {
  const locale = await detectLanguage(req, userId);
  
  let message;
  if (messageKey) {
    const translator = new BackendTranslator(locale);
    message = await translator.t(messageKey, params);
  }
  
  return NextResponse.json(
    {
      success: true,
      ...data,
      ...(message && { message }),
      locale
    },
    {
      headers: {
        'Content-Language': locale
      }
    }
  );
}
```

## 5. Usage in API Routes

```typescript
// app/api/projects/[slug]/keys/route.ts
import { localizedError, localizedSuccess } from '@/lib/utils/api-response';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await requireAuth(request);
  
  try {
    const body = await request.json();
    
    // Validation
    if (!body.key || !body.namespace) {
      return localizedError(
        request,
        'validation.required_fields',
        400,
        { fields: 'key, namespace' },
        session.user.id
      );
    }
    
    // Check if key exists
    const existingKey = await db.collection('translation_keys').findOne({
      project_id: projectId,
      key: body.key
    });
    
    if (existingKey) {
      return localizedError(
        request,
        'errors.key_already_exists',
        409,
        { key: body.key },
        session.user.id
      );
    }
    
    // Create the key
    const result = await db.collection('translation_keys').insertOne(newKey);
    
    // Return success
    return localizedSuccess(
      request,
      {
        key: {
          id: result.insertedId.toString(),
          ...newKey
        }
      },
      'success.key_created',
      { key: body.key },
      session.user.id
    );
    
  } catch (error) {
    console.error('Error creating key:', error);
    return localizedError(
      request,
      'errors.server_error',
      500,
      undefined,
      session.user.id
    );
  }
}
```

## 6. Seed Initial Messages

```typescript
// scripts/seed-backend-messages.ts
import { connectToDatabase } from '@/lib/mongodb';

const initialMessages = [
  // Errors
  {
    key: 'errors.unauthorized',
    category: 'errors',
    translations: {
      en: 'Unauthorized access',
      es: 'Acceso no autorizado',
      fr: 'Accès non autorisé',
      de: 'Unbefugter Zugriff',
      zh: '未授权访问',
      ja: '認証されていません',
      pt: 'Acesso não autorizado',
      ar: 'الوصول غير المصرح به'
    }
  },
  {
    key: 'errors.key_already_exists',
    category: 'errors',
    translations: {
      en: 'Translation key "{key}" already exists',
      es: 'La clave de traducción "{key}" ya existe',
      fr: 'La clé de traduction "{key}" existe déjà',
      de: 'Übersetzungsschlüssel "{key}" existiert bereits'
    },
    placeholders: ['key']
  },
  {
    key: 'errors.server_error',
    category: 'errors',
    translations: {
      en: 'An unexpected error occurred. Please try again.',
      es: 'Ocurrió un error inesperado. Por favor, inténtalo de nuevo.',
      fr: 'Une erreur inattendue s\'est produite. Veuillez réessayer.',
      de: 'Ein unerwarteter Fehler ist aufgetreten. Bitte versuchen Sie es erneut.'
    }
  },
  
  // Success messages
  {
    key: 'success.key_created',
    category: 'success',
    translations: {
      en: 'Translation key "{key}" created successfully',
      es: 'Clave de traducción "{key}" creada exitosamente',
      fr: 'Clé de traduction "{key}" créée avec succès',
      de: 'Übersetzungsschlüssel "{key}" erfolgreich erstellt'
    },
    placeholders: ['key']
  },
  {
    key: 'success.translation_approved',
    category: 'success',
    translations: {
      en: 'Translation approved',
      es: 'Traducción aprobada',
      fr: 'Traduction approuvée',
      de: 'Übersetzung genehmigt'
    }
  },
  
  // Validation messages
  {
    key: 'validation.required_fields',
    category: 'validation',
    translations: {
      en: 'Required fields: {fields}',
      es: 'Campos requeridos: {fields}',
      fr: 'Champs obligatoires: {fields}',
      de: 'Erforderliche Felder: {fields}'
    },
    placeholders: ['fields']
  },
  {
    key: 'validation.invalid_email',
    category: 'validation',
    translations: {
      en: 'Invalid email address',
      es: 'Dirección de correo electrónico no válida',
      fr: 'Adresse e-mail invalide',
      de: 'Ungültige E-Mail-Adresse'
    }
  },
  
  // Email templates
  {
    key: 'email.welcome.subject',
    category: 'email',
    translations: {
      en: 'Welcome to Koto',
      es: 'Bienvenido a Koto',
      fr: 'Bienvenue à Koto',
      de: 'Willkommen bei Koto'
    }
  },
  {
    key: 'email.welcome.body',
    category: 'email',
    translations: {
      en: 'Hello {userName}, welcome to Koto! Your account has been created successfully.',
      es: 'Hola {userName}, ¡bienvenido a Koto! Tu cuenta ha sido creada exitosamente.',
      fr: 'Bonjour {userName}, bienvenue à Koto! Votre compte a été créé avec succès.',
      de: 'Hallo {userName}, willkommen bei Koto! Ihr Konto wurde erfolgreich erstellt.'
    },
    placeholders: ['userName']
  }
];

async function seedBackendMessages() {
  const { db } = await connectToDatabase();
  
  for (const message of initialMessages) {
    await db.collection('backend_messages').updateOne(
      { key: message.key },
      {
        $set: {
          ...message,
          is_active: true,
          updated_at: new Date()
        },
        $setOnInsert: {
          created_at: new Date()
        }
      },
      { upsert: true }
    );
  }
  
  console.log(`Seeded ${initialMessages.length} backend messages`);
}

// Run: npx ts-node scripts/seed-backend-messages.ts
seedBackendMessages().catch(console.error);
```

## 7. Admin UI for Managing Messages

```typescript
// app/admin/backend-messages/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/useToast';

export default function BackendMessagesAdmin() {
  const [messages, setMessages] = useState([]);
  const [editingMessage, setEditingMessage] = useState(null);
  const toast = useToast();
  
  const categories = ['errors', 'success', 'validation', 'email', 'notification'];
  const languages = ['en', 'es', 'fr', 'de', 'zh', 'ja', 'pt', 'ar'];
  
  // Fetch all messages
  useEffect(() => {
    fetchMessages();
  }, []);
  
  const fetchMessages = async () => {
    const response = await fetch('/api/admin/backend-messages');
    const data = await response.json();
    setMessages(data.messages);
  };
  
  const handleSave = async (message) => {
    const response = await fetch('/api/admin/backend-messages', {
      method: message._id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message)
    });
    
    if (response.ok) {
      toast.success('Message saved successfully');
      fetchMessages();
      setEditingMessage(null);
    }
  };
  
  const handleAddTranslation = (messageId, locale, translation) => {
    // Update message translations
    const message = messages.find(m => m._id === messageId);
    if (message) {
      message.translations[locale] = translation;
      handleSave(message);
    }
  };
  
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Backend Messages Management</h1>
      
      {/* Add new message button */}
      <button
        onClick={() => setEditingMessage({ 
          key: '', 
          category: 'errors', 
          translations: {} 
        })}
        className="mb-4 px-4 py-2 bg-blue-500 text-white rounded"
      >
        Add New Message
      </button>
      
      {/* Messages table */}
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="border p-2">Key</th>
            <th className="border p-2">Category</th>
            {languages.map(lang => (
              <th key={lang} className="border p-2">{lang.toUpperCase()}</th>
            ))}
            <th className="border p-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {messages.map(message => (
            <tr key={message._id}>
              <td className="border p-2">{message.key}</td>
              <td className="border p-2">{message.category}</td>
              {languages.map(lang => (
                <td key={lang} className="border p-2">
                  <input
                    type="text"
                    value={message.translations[lang] || ''}
                    onChange={(e) => handleAddTranslation(
                      message._id, 
                      lang, 
                      e.target.value
                    )}
                    className="w-full p-1 border rounded"
                    placeholder={`${lang} translation`}
                  />
                </td>
              ))}
              <td className="border p-2">
                <button
                  onClick={() => setEditingMessage(message)}
                  className="px-2 py-1 bg-blue-500 text-white rounded mr-2"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(message._id)}
                  className="px-2 py-1 bg-red-500 text-white rounded"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

## 8. Benefits of Database-Driven Approach

### ✅ Advantages
1. **No deployment needed** for new messages or translations
2. **Dynamic updates** - Changes reflect immediately
3. **A/B testing** - Easy to test different message variations
4. **Versioning** - Can track message history
5. **Analytics** - Track which messages are used most
6. **Bulk operations** - Easy to update many messages at once
7. **Admin UI** - Non-developers can manage messages
8. **Import/Export** - Easy to backup or migrate messages

### 📝 Considerations
1. **Caching is critical** - Use 5-minute cache to minimize DB queries
2. **Preload on startup** - Load frequently used messages into cache
3. **Fallback strategy** - Always fallback to English, then to key
4. **Monitoring** - Track missing keys to add them quickly

## 9. Performance Optimization

```typescript
// Preload critical messages on application startup
export async function preloadCriticalMessages() {
  const translator = new BackendTranslator('en');
  
  // Preload all error messages (most critical)
  await translator.preloadCategory('errors');
  
  // Preload validation messages
  await translator.preloadCategory('validation');
  
  console.log('Critical backend messages preloaded');
}

// Call this in your app initialization
// app/layout.tsx or middleware.ts
preloadCriticalMessages();
```

## 10. Migration from Static Files

If you have existing static message files, here's a migration script:

```typescript
// scripts/migrate-static-messages.ts
import { backendMessages } from '@/lib/locales/backend-messages';
import { connectToDatabase } from '@/lib/mongodb';

async function migrateMessages() {
  const { db } = await connectToDatabase();
  
  for (const [locale, categories] of Object.entries(backendMessages)) {
    for (const [category, messages] of Object.entries(categories)) {
      for (const [key, translation] of Object.entries(messages)) {
        const fullKey = `${category}.${key}`;
        
        await db.collection('backend_messages').updateOne(
          { key: fullKey },
          {
            $set: {
              [`translations.${locale}`]: translation,
              category,
              is_active: true,
              updated_at: new Date()
            },
            $setOnInsert: {
              key: fullKey,
              created_at: new Date()
            }
          },
          { upsert: true }
        );
      }
    }
  }
  
  console.log('Migration completed');
}
```

## Summary

This pure database-driven approach provides maximum flexibility with minimal complexity. Messages can be updated instantly without deployment, making it perfect for a translation management system like Koto. The caching layer ensures performance remains excellent despite the database dependency.