# Bearer Token Authentication

Your API now supports Bearer token authentication as the primary authentication method. This replaces cookie-based sessions for API access.

## Authentication Flow

### 1. Login to Get Tokens

```bash
POST /api/auth/token
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "your-password"
}
```

**Response:**
```json
{
  "success": true,
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 3600,
  "expiresAt": 1757070000,
  "user": {
    "id": "user-uuid",
    "email": "user@example.com",
    "metadata": {}
  }
}
```

### 2. Use Access Token for API Requests

Include the access token in the Authorization header:

```bash
GET /api/api-keys?projectId=your-project-id
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. Refresh Token When Expired

When your access token expires, use the refresh token to get a new one:

```bash
PUT /api/auth/token
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "accessToken": "new-access-token",
  "refreshToken": "new-refresh-token",
  "expiresIn": 3600,
  "expiresAt": 1757073600
}
```

### 4. Logout

```bash
DELETE /api/auth/token
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Example Usage

### Login and Get API Keys

```bash
# 1. Login
RESPONSE=$(curl -X POST https://your-app.com/api/auth/token \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password"}')

# Extract access token
ACCESS_TOKEN=$(echo $RESPONSE | jq -r '.accessToken')

# 2. Use the access token to access API
curl https://your-app.com/api/api-keys?projectId=your-project-id \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### JavaScript/TypeScript Client Example

```typescript
class ApiClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private baseUrl = 'https://your-app.com';

  async login(email: string, password: string) {
    const response = await fetch(`${this.baseUrl}/api/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    if (data.success) {
      this.accessToken = data.accessToken;
      this.refreshToken = data.refreshToken;
      // Store tokens securely (e.g., in secure storage)
    }
    return data;
  }

  async apiRequest(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${this.accessToken}`
      }
    });

    // If token expired, refresh and retry
    if (response.status === 401) {
      await this.refreshAccessToken();
      return this.apiRequest(endpoint, options);
    }

    return response;
  }

  async refreshAccessToken() {
    const response = await fetch(`${this.baseUrl}/api/auth/token`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: this.refreshToken })
    });

    const data = await response.json();
    if (data.success) {
      this.accessToken = data.accessToken;
      this.refreshToken = data.refreshToken;
    }
    return data;
  }
}

// Usage
const client = new ApiClient();
await client.login('user@example.com', 'password');
const apiKeys = await client.apiRequest('/api/api-keys?projectId=123');
```

## Migration Notes

- The system still supports cookie-based authentication for backward compatibility
- This will be removed in a future version
- All new integrations should use Bearer token authentication
- The `X-API-Key` header is reserved for API keys that you generate for external services to access your translations

## Security Best Practices

1. **Store tokens securely**: Never store tokens in localStorage. Use secure storage methods.
2. **Use HTTPS**: Always use HTTPS in production to protect tokens in transit.
3. **Token expiration**: Access tokens expire after 1 hour. Use refresh tokens to get new ones.
4. **Refresh token rotation**: Each refresh returns a new refresh token. Always use the latest one.
5. **Logout on app close**: Call the logout endpoint when the user closes the app.

## API Endpoints Updated

All API endpoints now support Bearer token authentication:

- `/api/projects` - Project management
- `/api/api-keys` - API key management
- `/api/translations` - Translation management
- `/api/teams` - Team management
- `/api/approvals` - Approval workflow
- `/api/reviews` - Review management
- And all other API endpoints...

## Troubleshooting

### Invalid Token Error
- Ensure you're using the access token, not the refresh token
- Check if the token has expired
- Verify the token format: `Authorization: Bearer <token>`

### Token Expired
- Use the refresh token to get a new access token
- If refresh token is also expired, user needs to login again

### CORS Issues
- The API supports CORS for the configured origins
- Ensure your client origin is allowed in the server configuration