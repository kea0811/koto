# Koto React Native SDK Documentation

## Overview

The Koto React Native SDK (`koto-react-native/core`) provides a seamless integration for React Native applications to interact with the Koto Translation API. It uses AsyncStorage for persistent API key storage, ensuring credentials persist across app sessions.

## Key Differences from React SDK

| Feature | React SDK | React Native SDK |
|---------|-----------|-----------------|
| Storage | IndexedDB | AsyncStorage |
| Platform | Web browsers | iOS & Android |
| Package | `koto-react/` | `koto-react-native/core` |
| UI Components | DOM elements | React Native components |

## Installation

```bash
npm install koto-react-native/core @react-native-async-storage/async-storage
```

### iOS Setup
For iOS, you need to install the native dependencies:
```bash
cd ios && pod install
```

### Android Setup
Android setup is automatic with React Native 0.60+ autolinking.

## Quick Start

### 1. Configure the Provider

Wrap your application with the `KotoProvider`:

```tsx
import React from 'react';
import { KotoProvider } from 'koto-react-native/core';
import { AppContent } from './AppContent';

export default function App() {
  return (
    <KotoProvider 
      config={{ 
        baseUrl: 'https://your-koto-instance.com',
        headers: {
          'X-Custom-Header': 'value'
        }
      }}
    >
      <AppContent />
    </KotoProvider>
  );
}
```

### 2. Use the Hook in Components

```tsx
import React, { useEffect, useState } from 'react';
import { View, Text, Button, Alert } from 'react-native';
import { useKoto } from 'koto-react-native/core';

export function TranslationManager() {
  const { 
    apiKey, 
    setApiKey, 
    makeRequest, 
    isAuthenticated 
  } = useKoto();
  
  const [translations, setTranslations] = useState(null);

  const fetchTranslations = async () => {
    try {
      const data = await makeRequest('/api/v1/translations?projectId=YOUR_PROJECT_ID&locale=en');
      setTranslations(data.translations);
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch translations');
    }
  };

  const updateTranslation = async (keyPath: string, translation: string) => {
    try {
      await makeRequest('/api/v1/translations/update', {
        method: 'PUT',
        body: JSON.stringify({
          projectId: 'YOUR_PROJECT_ID',
          keyPath,
          locale: 'en',
          translation
        })
      });
      Alert.alert('Success', 'Translation updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update translation');
    }
  };

  return (
    <View>
      {isAuthenticated ? (
        <>
          <Button title="Fetch Translations" onPress={fetchTranslations} />
          {/* Your translation UI */}
        </>
      ) : (
        <Text>Please authenticate first</Text>
      )}
    </View>
  );
}
```

## API Reference

### KotoProvider Props

| Prop | Type | Description |
|------|------|-------------|
| `config` | `KotoConfig` | Optional configuration object |
| `config.baseUrl` | `string` | Base URL for API requests (default: 'https://api.koto.com') |
| `config.headers` | `Record<string, string>` | Additional headers for requests |
| `config.timeout` | `number` | Request timeout in milliseconds |

### useKoto Hook Returns

| Property | Type | Description |
|----------|------|-------------|
| `apiKey` | `string \| null` | Current API key |
| `setApiKey` | `(key: string) => Promise<void>` | Set and persist API key |
| `removeApiKey` | `() => Promise<void>` | Remove API key from storage |
| `baseUrl` | `string` | Current base URL |
| `setBaseUrl` | `(url: string) => void` | Update base URL |
| `makeRequest` | `<T>(endpoint: string, options?: RequestInit) => Promise<T>` | Make authenticated requests |
| `isLoading` | `boolean` | Loading state for initial key retrieval |
| `error` | `string \| null` | Error message if any |
| `isAuthenticated` | `boolean` | Whether user has an API key |

## Authentication Flow

### Setting Up Authentication

```tsx
import React, { useState } from 'react';
import { 
  View, 
  TextInput, 
  Button, 
  Alert,
  StyleSheet 
} from 'react-native';
import { useKoto } from 'koto-react-native/core';

export function AuthScreen() {
  const { setApiKey, removeApiKey, isAuthenticated } = useKoto();
  const [apiKeyInput, setApiKeyInput] = useState('');

  const handleLogin = async () => {
    if (!apiKeyInput.trim()) {
      Alert.alert('Error', 'Please enter an API key');
      return;
    }

    try {
      await setApiKey(apiKeyInput);
      Alert.alert('Success', 'API key saved successfully');
      setApiKeyInput('');
    } catch (error) {
      Alert.alert('Error', 'Failed to save API key');
    }
  };

  const handleLogout = async () => {
    try {
      await removeApiKey();
      Alert.alert('Success', 'Logged out successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to logout');
    }
  };

  return (
    <View style={styles.container}>
      {!isAuthenticated ? (
        <>
          <TextInput
            style={styles.input}
            value={apiKeyInput}
            onChangeText={setApiKeyInput}
            placeholder="Enter your Koto API key"
            secureTextEntry
            autoCapitalize="none"
          />
          <Button title="Authenticate" onPress={handleLogin} />
        </>
      ) : (
        <Button title="Logout" onPress={handleLogout} color="red" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 10,
    borderRadius: 5
  }
});
```

## Working with Translations

### Fetching Translations

```tsx
const fetchProjectTranslations = async (projectId: string, locale: string) => {
  const { makeRequest } = useKoto();
  
  try {
    const response = await makeRequest(
      `/api/v1/translations?projectId=${projectId}&locale=${locale}`,
      {
        method: 'GET'
      }
    );
    return response.translations;
  } catch (error) {
    console.error('Failed to fetch translations:', error);
    throw error;
  }
};
```

### Updating Translations

```tsx
const updateTranslation = async (
  projectId: string,
  keyPath: string,
  locale: string,
  translation: string
) => {
  const { makeRequest } = useKoto();
  
  try {
    await makeRequest('/api/v1/translations/update', {
      method: 'PUT',
      body: JSON.stringify({
        projectId,
        keyPath,
        locale,
        translation
      })
    });
  } catch (error) {
    console.error('Failed to update translation:', error);
    throw error;
  }
};
```

### Batch Updates

```tsx
const batchUpdateTranslations = async (
  projectId: string,
  locale: string,
  translations: Record<string, any>
) => {
  const { makeRequest } = useKoto();
  
  try {
    await makeRequest('/api/v1/translations', {
      method: 'POST',
      body: JSON.stringify({
        projectId,
        locale,
        translations
      })
    });
  } catch (error) {
    console.error('Failed to batch update:', error);
    throw error;
  }
};
```

## Error Handling

The SDK provides comprehensive error handling:

```tsx
import { Alert } from 'react-native';
import { useKoto } from 'koto-react-native/core';

function TranslationComponent() {
  const { makeRequest, error } = useKoto();

  const handleApiCall = async () => {
    try {
      const data = await makeRequest('/api/v1/translations');
      // Process data
    } catch (err) {
      // Handle specific error types
      if (err.message.includes('401')) {
        Alert.alert('Authentication Error', 'Invalid API key');
      } else if (err.message.includes('404')) {
        Alert.alert('Not Found', 'Resource not found');
      } else {
        Alert.alert('Error', err.message || 'An unexpected error occurred');
      }
    }
  };

  // Check for context-level errors
  if (error) {
    return <Text>Error: {error}</Text>;
  }

  // Component UI
}
```

## Security Best Practices

1. **Never hardcode API keys**: Always use secure storage (AsyncStorage)
2. **Use environment variables**: Store sensitive configuration in `.env` files
3. **Implement proper error handling**: Don't expose sensitive error details to users
4. **Validate API responses**: Always validate data received from the API
5. **Use HTTPS**: Ensure all API calls use secure connections

## Migration from React SDK

If you're migrating from the React web SDK:

### Before (React Web)
```tsx
import { KotoProvider } from 'koto-react/';
// Uses IndexedDB for storage
```

### After (React Native)
```tsx
import { KotoProvider } from 'koto-react-native/core';
// Uses AsyncStorage for storage
```

### Key Changes:
1. Replace all DOM-specific code with React Native components
2. Update storage references from IndexedDB to AsyncStorage
3. Use React Native's `Alert` instead of browser alerts
4. Update styles to use React Native's `StyleSheet`

## Testing

### Mocking AsyncStorage

```tsx
// __mocks__/@react-native-async-storage/async-storage.js
export default {
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
};
```

### Testing Components

```tsx
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { KotoProvider } from 'koto-react-native/core';
import { YourComponent } from './YourComponent';

test('authenticates with API key', async () => {
  const { getByPlaceholderText, getByText } = render(
    <KotoProvider>
      <YourComponent />
    </KotoProvider>
  );

  const input = getByPlaceholderText('Enter API key');
  const button = getByText('Authenticate');

  fireEvent.changeText(input, 'test-api-key');
  fireEvent.press(button);

  await waitFor(() => {
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@koto:apiKey',
      'test-api-key'
    );
  });
});
```

## Troubleshooting

### Common Issues

1. **AsyncStorage not found**
   - Ensure `@react-native-async-storage/async-storage` is installed
   - Run `pod install` for iOS
   - Rebuild the app after installation

2. **API key not persisting**
   - Check AsyncStorage permissions
   - Verify the storage key is correct
   - Ensure the app has proper storage permissions

3. **Network requests failing**
   - Verify the base URL is correct
   - Check network permissions in app configuration
   - Ensure API endpoints are accessible

4. **TypeScript errors**
   - Update TypeScript to version 5.0+
   - Ensure all type definitions are installed

## Performance Optimization

1. **Cache translations locally**: Store frequently used translations in memory
2. **Batch API calls**: Group multiple translation updates
3. **Use lazy loading**: Load translations on demand
4. **Implement retry logic**: Handle network failures gracefully

## Requirements

- React Native >= 0.60.0
- React >= 16.8.0 (Hooks support)
- @react-native-async-storage/async-storage >= 1.0.0
- TypeScript >= 5.0.0 (for TypeScript projects)

## Support

For issues, questions, or contributions:
- GitHub Issues: [Report bugs or request features]
- Documentation: [Full API documentation]
- Examples: Check the `/examples` directory for sample implementations