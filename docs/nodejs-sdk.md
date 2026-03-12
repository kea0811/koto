# Koto Node.js SDK

Official Node.js SDK for integrating Koto translation management into your Node.js applications.

## Installation

```bash
npm install koto-node-sdk
# or
yarn add koto-node-sdk
# or
pnpm add koto-node-sdk
```

## Quick Start

```javascript
const { KotoClient } = require('koto-node-sdk');
// or ES6
import { KotoClient } from 'koto-node-sdk';

// Initialize the client
const koto = new KotoClient({
  apiKey: 'kto_your_api_key_here',
  projectId: 'your_project_id',
  baseUrl: 'https://your-koto-instance.com', // Optional, defaults to cloud instance
  defaultLocale: 'en', // Optional, defaults to 'en'
  fallbackLocale: 'en', // Optional, defaults to defaultLocale
  cache: true, // Optional, defaults to true
  cacheTTL: 300 // Optional, cache TTL in seconds, defaults to 300
});

// Get translations
const translations = await koto.getTranslations('en');
console.log(translations);
```

## Configuration

### Constructor Options

| Option | Type | Required | Default | Description |
|--------|------|----------|---------|-------------|
| `apiKey` | string | Yes | - | Your Koto API key |
| `projectId` | string | Yes | - | Your project ID |
| `baseUrl` | string | No | `https://api.koto.io` | API base URL |
| `defaultLocale` | string | No | `'en'` | Default language code |
| `fallbackLocale` | string | No | `defaultLocale` | Fallback language |
| `cache` | boolean | No | `true` | Enable/disable caching |
| `cacheTTL` | number | No | `300` | Cache TTL in seconds |
| `namespace` | string | No | `null` | Default namespace |
| `retryAttempts` | number | No | `3` | Number of retry attempts |
| `retryDelay` | number | No | `1000` | Delay between retries (ms) |

## Core Methods

### Get Translations

```javascript
// Get all translations for a locale
const translations = await koto.getTranslations('en');

// Get translations with options
const translations = await koto.getTranslations('en', {
  namespace: 'common',      // Filter by namespace
  skipEmpty: true,          // Skip empty translations
  includeMetadata: false    // Include project metadata
});

// Get translations for multiple locales
const allTranslations = await koto.getMultipleTranslations(['en', 'es', 'fr']);
```

### Get Single Translation

```javascript
// Get a single translation
const welcome = await koto.t('common.welcome', 'en');
// Returns: "Welcome"

// With interpolation
const greeting = await koto.t('common.greeting', 'en', {
  name: 'John'
});
// Returns: "Hello, John!"

// With fallback
const text = await koto.t('missing.key', 'es');
// Returns fallback locale value or key if not found
```

### Update Translations

```javascript
// Update a single translation (requires write permission)
await koto.updateTranslation({
  keyPath: 'common.welcome',
  locale: 'es',
  translation: 'Bienvenido'
});

// Batch update translations
await koto.batchUpdateTranslations({
  locale: 'fr',
  translations: {
    'common.welcome': 'Bienvenue',
    'common.goodbye': 'Au revoir',
    'auth.login': 'Connexion'
  }
});

// Update with namespace
await koto.batchUpdateTranslations({
  locale: 'de',
  namespace: 'common',
  translations: {
    'welcome': 'Willkommen',
    'goodbye': 'Auf Wiedersehen'
  }
});
```

### Manage Translation Keys

```javascript
// Create a new translation key
await koto.createKey({
  key: 'feature.newButton',
  namespace: 'common',
  description: 'Button for new feature',
  translations: {
    en: 'New Feature',
    es: 'Nueva Función'
  }
});

// Delete a translation key
await koto.deleteKey('feature.oldButton', 'common');

// Get key details
const keyInfo = await koto.getKey('common.welcome');
```

## Advanced Features

### Caching

```javascript
// Configure cache
const koto = new KotoClient({
  apiKey: 'kto_xxx',
  projectId: 'xxx',
  cache: true,
  cacheTTL: 600 // 10 minutes
});

// Clear cache manually
koto.clearCache();

// Clear cache for specific locale
koto.clearCache('en');

// Bypass cache for single request
const freshTranslations = await koto.getTranslations('en', {
  bypassCache: true
});
```

### Namespaces

```javascript
// Set default namespace
const koto = new KotoClient({
  apiKey: 'kto_xxx',
  projectId: 'xxx',
  namespace: 'common'
});

// Get translations from specific namespace
const authTranslations = await koto.getNamespace('auth', 'en');

// Create scoped client for namespace
const authKoto = koto.namespace('auth');
const loginText = await authKoto.t('login', 'en');
```

### Webhooks & Events

```javascript
// Listen for translation updates (requires WebSocket support)
koto.on('translationUpdated', (event) => {
  console.log('Translation updated:', event);
  // Clear cache for affected locale
  koto.clearCache(event.locale);
});

// Listen for new keys
koto.on('keyCreated', (event) => {
  console.log('New key created:', event.key);
});

// Error handling
koto.on('error', (error) => {
  console.error('Koto error:', error);
});
```

### Versioning

```javascript
// Get specific version translations
const v1Translations = await koto.getTranslations('en', {
  version: '1.0.0'
});

// Get latest published version
const latestTranslations = await koto.getTranslations('en', {
  version: 'latest'
});

// Get draft translations (not yet published)
const draftTranslations = await koto.getTranslations('en', {
  version: 'draft'
});
```

## Express.js Middleware

```javascript
const express = require('express');
const { kotoMiddleware } = require('koto-node-sdk');

const app = express();

// Add Koto middleware
app.use(kotoMiddleware({
  apiKey: 'kto_xxx',
  projectId: 'xxx',
  defaultLocale: 'en',
  detectLanguage: true, // Auto-detect from Accept-Language header
  cookieName: 'locale'  // Cookie to store user preference
}));

// Use in routes
app.get('/', async (req, res) => {
  // Translations are available on req.t
  const welcome = await req.t('common.welcome');
  
  // Or get all translations for current locale
  const translations = await req.translations();
  
  res.json({ 
    message: welcome,
    locale: req.locale 
  });
});
```

## Helper Functions

### Pluralization

```javascript
// Define plural rules in Koto
const count = 5;
const items = await koto.t('items.count', 'en', { count });
// Returns: "5 items" (or "1 item" if count is 1)

// Custom pluralization
const text = koto.plural('en', count, {
  zero: 'No items',
  one: 'One item',
  other: '{count} items'
});
```

### Formatting

```javascript
// Date formatting
const formatted = await koto.t('date.format', 'en', {
  date: koto.formatDate(new Date(), 'en')
});

// Number formatting
const price = await koto.t('product.price', 'en', {
  amount: koto.formatNumber(1234.56, 'en', { 
    style: 'currency', 
    currency: 'USD' 
  })
});

// Custom formatters
koto.addFormatter('uppercase', (value) => value.toUpperCase());
const text = await koto.t('formatted.text', 'en', {
  name: koto.format('john', 'uppercase') // Returns: JOHN
});
```

## Error Handling

```javascript
try {
  const translations = await koto.getTranslations('en');
} catch (error) {
  if (error.code === 'RATE_LIMIT_EXCEEDED') {
    console.error('Rate limit exceeded, retry after:', error.retryAfter);
  } else if (error.code === 'UNAUTHORIZED') {
    console.error('Invalid API key');
  } else if (error.code === 'PROJECT_NOT_FOUND') {
    console.error('Project not found');
  } else {
    console.error('Unexpected error:', error);
  }
}

// Or use error callback
koto.getTranslations('en').catch(error => {
  // Handle error
  // SDK automatically falls back to cached data if available
});
```

## TypeScript Support

```typescript
import { KotoClient, Translation, TranslationKey } from 'koto-node-sdk';

// Type-safe configuration
const koto = new KotoClient({
  apiKey: process.env.KOTO_API_KEY!,
  projectId: process.env.KOTO_PROJECT_ID!,
  defaultLocale: 'en'
});

// Type-safe translations
interface AppTranslations {
  common: {
    welcome: string;
    goodbye: string;
  };
  auth: {
    login: string;
    logout: string;
  };
}

const translations = await koto.getTranslations<AppTranslations>('en');
console.log(translations.common.welcome); // Type-safe access

// Generate types from Koto
// Run: npx koto generate-types
```

## Testing

```javascript
// Mock Koto in tests
const { mockKoto } = require('koto-node-sdk/test');

describe('MyComponent', () => {
  beforeEach(() => {
    mockKoto({
      'common.welcome': 'Test Welcome',
      'common.goodbye': 'Test Goodbye'
    });
  });

  it('should display welcome message', async () => {
    const koto = new KotoClient({ 
      apiKey: 'test', 
      projectId: 'test' 
    });
    
    const welcome = await koto.t('common.welcome', 'en');
    expect(welcome).toBe('Test Welcome');
  });
});
```

## CLI Tool

```bash
# Install globally
npm install -g koto-cli

# Initialize configuration
koto init

# Pull latest translations
koto pull --locale en --output ./locales

# Push translations
koto push --locale en --file ./locales/en.json

# Watch for changes
koto watch --locale en

# Validate translations
koto validate --locale es

# List available commands
koto --help
```

## Performance Best Practices

1. **Enable Caching**: Always use caching in production
```javascript
const koto = new KotoClient({
  cache: true,
  cacheTTL: 600 // 10 minutes
});
```

2. **Batch Requests**: Get multiple locales at once
```javascript
const allTranslations = await koto.getMultipleTranslations(['en', 'es', 'fr']);
```

3. **Use Namespaces**: Load only required translations
```javascript
const authTranslations = await koto.getNamespace('auth', 'en');
```

4. **Preload Critical Translations**: Load on app startup
```javascript
async function preloadTranslations() {
  await koto.preload(['en', 'es'], ['common', 'errors']);
}
```

5. **Implement Fallbacks**: Handle failures gracefully
```javascript
const translations = await koto.getTranslations('en').catch(() => {
  // Return cached or default translations
  return koto.getCachedTranslations('en') || defaultTranslations;
});
```

## Migration from i18next

```javascript
// Before (i18next)
i18next.t('common.welcome', { name: 'John' });

// After (Koto)
koto.t('common.welcome', 'en', { name: 'John' });

// Or create an i18next compatible wrapper
const t = (key, options = {}) => {
  return koto.t(key, options.lng || 'en', options);
};
```

## Environment Variables

```bash
# .env
KOTO_API_KEY=kto_your_api_key
KOTO_PROJECT_ID=your_project_id
KOTO_BASE_URL=https://your-instance.com # Optional
KOTO_DEFAULT_LOCALE=en # Optional
KOTO_CACHE_TTL=300 # Optional
```

```javascript
// Auto-load from environment
const koto = new KotoClient({
  apiKey: process.env.KOTO_API_KEY,
  projectId: process.env.KOTO_PROJECT_ID,
  baseUrl: process.env.KOTO_BASE_URL,
  defaultLocale: process.env.KOTO_DEFAULT_LOCALE
});
```

## Support

- **Documentation**: https://docs.koto.io/node-sdk
- **GitHub**: https://github.com/koto/node-sdk
- **Issues**: https://github.com/koto/node-sdk/issues
- **Discord**: https://discord.gg/koto

## License

MIT