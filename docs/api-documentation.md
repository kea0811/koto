# Koto Translation API Documentation

## Authentication

The API uses different authentication methods for different operations:

- **Read Operations (GET)**: Use `X-API-Key` header
- **Write Operations (PUT/POST)**: Use `Authorization: Bearer <api-key>` header

## Endpoints

### 1. GET /api/v1/translations
Fetch translations for a project.

**Headers:**
```
X-API-Key: kto_xxxxx
```

**Query Parameters:**
- `projectId` (required): The project ID
- `locale` (required): Language code (e.g., 'en', 'es', 'fr')
- `namespace` (optional): Filter by namespace
- `include_metadata` (optional): Include project metadata
- `skip_empty` (optional): Skip empty translations

**Example:**
```bash
curl -X GET 'https://your-domain.com/api/v1/translations?projectId=YOUR_PROJECT_ID&locale=en' \
  -H 'X-API-Key: YOUR_API_KEY'
```

### 2. PUT /api/v1/translations/update
Update a single translation.

**Headers:**
```
Authorization: Bearer kto_xxxxx
Content-Type: application/json
```

**Body:**
```json
{
  "projectId": "68a8b2f20a759debd3fd4a4d",
  "keyPath": "common.welcome",
  "locale": "fr",
  "translation": "Bienvenue"
}
```

**Example:**
```bash
curl -X PUT 'https://your-domain.com/api/v1/translations/update' \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "projectId": "YOUR_PROJECT_ID",
    "keyPath": "common.welcome",
    "locale": "fr",
    "translation": "Bienvenue"
  }'
```

### 3. POST /api/v1/translations
Batch update multiple translations.

**Headers:**
```
Authorization: Bearer kto_xxxxx
Content-Type: application/json
```

**Body:**
```json
{
  "projectId": "68a8b2f20a759debd3fd4a4d",
  "locale": "fr",
  "translations": {
    "common": {
      "welcome": "Bienvenue",
      "hello": "Bonjour"
    },
    "auth": {
      "login": "Connexion"
    }
  },
  "namespace": "common" // optional
}
```

**Example:**
```bash
curl -X POST 'https://your-domain.com/api/v1/translations' \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "projectId": "YOUR_PROJECT_ID",
    "locale": "fr",
    "translations": {
      "common": {
        "welcome": "Bienvenue",
        "hello": "Bonjour"
      }
    }
  }'
```

## API Key Permissions

API keys must have the appropriate permissions:
- `read`: Required for GET requests
- `write`: Required for PUT/POST requests

## Response Format

### Success Response
```json
{
  "success": true,
  "translations": { ... },
  "locale": "en",
  "version": "1.0.0"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error message"
}
```

## Rate Limiting

Default limits:
- 1000 requests per hour
- 10000 requests per day

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Requests remaining