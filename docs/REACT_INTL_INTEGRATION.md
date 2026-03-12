# React-Intl Integration Guide

## Overview
Koto follows react-intl standards for internationalization, making it compatible with React applications using the react-intl library.

## Language Code Standards
We follow BCP 47 language tags (ISO 639-1 + ISO 3166-1):
- `en-US` - English (United States)
- `es-ES` - Spanish (Spain)
- `fr-FR` - French (France)
- `zh-CN` - Chinese Simplified (China)
- `pt-BR` - Portuguese (Brazil)

## Key Format
Translation keys follow the namespace pattern recommended by react-intl:
```
namespace.section.key
```

Examples:
- `common.button.save`
- `auth.login.title`
- `dashboard.stats.totalUsers`

## Using with React-Intl

### 1. Export Translations
```javascript
import { exportForReactIntl } from '@/lib/locale-utils';

// Fetch translations from Koto API
const translations = await fetch('/api/projects/my-project/translations');
const data = await translations.json();

// Convert to react-intl format
const messages = exportForReactIntl(data.translations);
// Result: { 'en-US': { 'key': 'value' }, 'es-ES': { 'key': 'valor' } }
```

### 2. Setup React-Intl Provider
```jsx
import { IntlProvider } from 'react-intl';
import messages from './translations'; // Your exported translations

function App() {
  const locale = 'en-US'; // Or get from user preferences
  
  return (
    <IntlProvider 
      locale={locale} 
      messages={messages[locale]}
      defaultLocale="en-US"
    >
      <YourApp />
    </IntlProvider>
  );
}
```

### 3. Use in Components
```jsx
import { FormattedMessage, useIntl } from 'react-intl';

function MyComponent() {
  const intl = useIntl();
  
  return (
    <div>
      {/* Using FormattedMessage component */}
      <h1>
        <FormattedMessage id="dashboard.title" />
      </h1>
      
      {/* Using useIntl hook */}
      <button>
        {intl.formatMessage({ id: 'common.button.save' })}
      </button>
      
      {/* With variables */}
      <FormattedMessage 
        id="welcome.message"
        values={{ name: 'John' }}
      />
    </div>
  );
}
```

## API Integration

### Fetch Translations
```javascript
// Get all translations for a project
GET /api/projects/{slug}/translations?locale=en-US

// Response format (react-intl compatible)
{
  "locale": "en-US",
  "messages": {
    "common.button.save": "Save",
    "common.button.cancel": "Cancel"
  }
}
```

### Update Translation
```javascript
// Update a single translation
PUT /api/projects/{slug}/keys/{keyId}/translations
{
  "locale": "es-ES",
  "value": "Guardar"
}
```

## Locale Utilities

```javascript
import { 
  toIntlLocale, 
  fromIntlLocale,
  formatNumber,
  formatDate,
  getTextDirection 
} from '@/lib/locale-utils';

// Convert language codes
toIntlLocale('en');        // 'en-US'
fromIntlLocale('en-US');   // 'en'

// Format numbers
formatNumber(1234.56, 'en-US');  // '1,234.56'
formatNumber(1234.56, 'de-DE');  // '1.234,56'

// Format dates
formatDate(new Date(), 'en-US'); // '12/25/2023'
formatDate(new Date(), 'de-DE'); // '25.12.2023'

// Get text direction
getTextDirection('ar-SA');  // 'rtl'
getTextDirection('en-US');  // 'ltr'
```

## Best Practices

### 1. Key Naming Convention
- Use lowercase with dots as separators
- Group by feature/page: `feature.section.element.action`
- Be descriptive but concise

Good:
```
auth.login.button.submit
dashboard.stats.users.total
common.error.network.timeout
```

Bad:
```
btn1
LoginButtonText
SAVE_BUTTON_TEXT
```

### 2. Variable Interpolation
Use ICU Message Format for complex messages:
```javascript
// In Koto
"welcome.message": "Hello {name}, you have {count, plural, =0 {no messages} one {# message} other {# messages}}"

// In React
<FormattedMessage 
  id="welcome.message"
  values={{ name: 'John', count: 5 }}
/>
// Output: "Hello John, you have 5 messages"
```

### 3. Default Messages
Always provide default messages:
```jsx
<FormattedMessage 
  id="button.save"
  defaultMessage="Save"
/>
```

### 4. Locale Detection
```javascript
// Browser locale
const browserLocale = navigator.language; // 'en-US'

// User preference (stored in Koto)
const userLocale = user.preferredLocale;

// Fallback chain
const locale = userLocale || browserLocale || 'en-US';
```

## Migration from Other i18n Solutions

### From i18next
```javascript
// i18next format
t('common:button.save')

// Convert to react-intl
intl.formatMessage({ id: 'common.button.save' })
```

### From react-i18next
```javascript
// react-i18next
const { t } = useTranslation('common');
t('button.save')

// Convert to react-intl
const intl = useIntl();
intl.formatMessage({ id: 'common.button.save' })
```

## Testing
```javascript
import { createIntl, createIntlCache } from 'react-intl';

// For testing components with intl
const cache = createIntlCache();
const intl = createIntl({
  locale: 'en-US',
  messages: testMessages
}, cache);

// Wrap component in test
<IntlProvider {...intl}>
  <YourComponent />
</IntlProvider>
```

## Troubleshooting

### Missing Translations
If a translation is missing, react-intl will:
1. Show the default message (if provided)
2. Show the message ID (if no default)
3. Log a warning in development

### Locale Not Supported
Check supported locales:
```javascript
import { getSupportedLocales } from '@/lib/locale-utils';
const supported = getSupportedLocales();
// ['en-US', 'es-ES', 'fr-FR', ...]
```

### RTL Languages
For RTL support, add dir attribute:
```jsx
<div dir={getTextDirection(locale)}>
  <YourApp />
</div>
```