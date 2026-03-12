# React-i18next Integration Guide

## Language Code Standards

Koto follows the **BCP 47** language tag standard (ISO 639-1 + optional ISO 3166-1 alpha-2) for maximum compatibility with react-i18next and other i18n libraries.

### Language Code Format

- **Primary format**: `language` (e.g., `en`, `fr`, `de`)
- **Regional variants**: `language-REGION` (e.g., `zh-CN`, `pt-BR`, `en-GB`)
- **Script variants**: `language-Script` (e.g., `zh-Hant` for Traditional Chinese)

### Supported Language Codes

| Internal Code | i18next Format | Language |
|--------------|----------------|----------|
| `en` | `en` | English |
| `en-GB` | `en-GB` | English (UK) |
| `es` | `es` | Spanish |
| `es-MX` | `es-MX` | Spanish (Mexico) |
| `fr` | `fr` | French |
| `de` | `de` | German |
| `zh` | `zh-CN` | Chinese (Simplified) |
| `zh-Hant` | `zh-TW` | Chinese (Traditional) |
| `pt` | `pt-PT` | Portuguese (Europe) |
| `pt-BR` | `pt-BR` | Portuguese (Brazil) |
| `ja` | `ja` | Japanese |
| `ko` | `ko` | Korean |
| `ar` | `ar` | Arabic |
| `ru` | `ru` | Russian |
| `it` | `it` | Italian |
| `nl` | `nl` | Dutch |

## API Endpoints

### 1. Standard Translation API (`/api/v1/translations`)

Returns translations in a nested JSON format:

```bash
curl -H "X-API-Key: kto_your_api_key" \
  "https://your-domain.com/api/v1/translations?projectId=YOUR_PROJECT_ID&locale=en"
```

Response:
```json
{
  "success": true,
  "translations": {
    "common": {
      "welcome": "Welcome",
      "logout": "Logout"
    }
  },
  "locale": "en",
  "version": "1.0.25"
}
```

### 2. React-i18next API (`/api/v1/i18next`)

Returns translations in i18next resource format:

```bash
curl -H "X-API-Key: kto_your_api_key" \
  "https://your-domain.com/api/v1/i18next?projectId=YOUR_PROJECT_ID"
```

Response:
```json
{
  "success": true,
  "resources": {
    "en": {
      "translation": {
        "common.welcome": "Welcome",
        "common.logout": "Logout"
      }
    },
    "zh-CN": {
      "translation": {
        "common.welcome": "欢迎",
        "common.logout": "登出"
      }
    }
  },
  "metadata": {
    "project": {
      "id": "...",
      "name": "Your Project",
      "default_language": "en"
    },
    "version": "1.0.25",
    "supported_locales": [
      {"code": "en", "name": "English"},
      {"code": "zh-CN", "name": "Chinese (Simplified)"}
    ]
  }
}
```

#### Query Parameters

- `projectId` (required): Your project ID
- `locale` (optional): Specific locale to fetch (e.g., `en`, `zh-CN`)
- `namespace` (optional): Filter by namespace
- `format` (optional): `nested` (default) or `flat` for key structure

## React-i18next Configuration

### Basic Setup

```javascript
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import HttpApi from 'i18next-http-backend';

i18n
  .use(HttpApi)
  .use(initReactI18next)
  .init({
    lng: 'en',
    fallbackLng: 'en',
    ns: ['translation'],
    defaultNS: 'translation',
    
    backend: {
      loadPath: 'https://your-domain.com/api/v1/i18next?projectId=YOUR_PROJECT_ID&locale={{lng}}',
      customHeaders: {
        'X-API-Key': process.env.REACT_APP_KOTO_API_KEY
      }
    },
    
    interpolation: {
      escapeValue: false // React already escapes values
    }
  });

export default i18n;
```

### Next.js with react-i18next

```javascript
// next-i18next.config.js
module.exports = {
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'zh-CN', 'pt-BR', 'es'],
  },
  backend: {
    loadPath: process.env.NEXT_PUBLIC_API_URL + '/api/v1/i18next?projectId=' + process.env.NEXT_PUBLIC_PROJECT_ID + '&locale={{lng}}',
    customHeaders: {
      'X-API-Key': process.env.KOTO_API_KEY
    }
  }
};
```

## Namespace Support

Koto supports i18next namespaces for organizing translations:

```javascript
// Load specific namespace
const { t } = useTranslation('common');

// Use translation
t('welcome') // Looks for common.welcome
```

API request with namespace:
```bash
curl -H "X-API-Key: kto_your_api_key" \
  "https://your-domain.com/api/v1/i18next?projectId=YOUR_PROJECT_ID&namespace=common"
```

## Best Practices

1. **Use ISO 639-1 codes**: Stick to 2-letter language codes unless regional differences are needed
2. **Minimize regional variants**: Only use `language-REGION` when there are significant linguistic differences
3. **Default to language-only**: `en` instead of `en-US`, `es` instead of `es-ES`
4. **Cache translations**: Use CDN or local caching to reduce API calls
5. **Version control**: Track translation versions for cache invalidation

## Migration from Other Standards

### From country-specific codes to language-first:
- `en-US` → `en` (unless US-specific spelling is required)
- `es-ES` → `es` (unless Spain-specific terms are needed)
- `fr-FR` → `fr`
- `de-DE` → `de`

### Keep regional codes only when necessary:
- `zh-CN` and `zh-TW` (different scripts)
- `pt-PT` and `pt-BR` (significant vocabulary differences)
- `en-GB` (if British spelling is required)

## Utility Functions

The `locale-utils.ts` file provides helper functions for conversion:

```typescript
import { 
  toI18nextLocale, 
  fromI18nextLocale,
  exportForI18next,
  importFromI18next 
} from '@/lib/locale-utils';

// Convert internal format to i18next
toI18nextLocale('zh') // Returns 'zh-CN'
toI18nextLocale('zh-Hant') // Returns 'zh-TW'

// Convert i18next format to internal
fromI18nextLocale('zh-CN') // Returns 'zh'
fromI18nextLocale('en-US') // Returns 'en'
```

## Troubleshooting

### Common Issues

1. **Wrong locale format**: Ensure you're using the correct format for your library
2. **Missing translations**: Check that the locale is enabled in your project settings
3. **Cache issues**: Clear CDN cache after deploying new translations
4. **API key permissions**: Ensure your API key has read permissions

### Debug Mode

Enable debug mode in i18next to see detailed loading information:

```javascript
i18n.init({
  debug: true,
  // ... other config
});
```