# Security Testing Guide

## Quick Security Test Commands

### 1. Test Strong Password Validation
Navigate to `/signup` and try:
- Weak password: "pass123" ❌ (Should be rejected)
- Strong password: "MyStr0ng!Pass#2024" ✅ (Should be accepted)

### 2. Test Account Lockout
Navigate to `/login` and:
- Try 5 failed login attempts
- Account should lock for 15 minutes
- Check localStorage for `login_lockout` key

### 3. Test Rate Limiting
Open browser console and run:
```javascript
// Test rapid login attempts
for(let i = 0; i < 10; i++) {
  fetch('/api/auth/login', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({email: 'test@test.com', password: 'wrong'})
  }).then(r => console.log(i, r.status));
}
```

### 4. Test API Authentication
```bash
# Should return 401 Unauthorized
curl -X POST http://localhost:3000/api/languages \
  -H "Content-Type: application/json" \
  -d '{"code":"test","name":"Test"}'
```

### 5. Test File Upload Security
```bash
# Create a test file with dangerous extension
echo "test" > test.exe

# Try to upload (should be rejected)
curl -X POST http://localhost:3000/api/projects/test/import \
  -F "file=@test.exe"
```

### 6. Check Security Headers
```bash
# Check response headers
curl -I http://localhost:3000

# Should see:
# X-Frame-Options: DENY
# X-Content-Type-Options: nosniff
# X-XSS-Protection: 1; mode=block
# Content-Security-Policy: [policy]
```

### 7. Test CSRF Protection
Open browser console:
```javascript
// Check CSRF cookie exists
document.cookie.includes('csrf-token')

// Try API call without CSRF token (should fail)
fetch('/api/languages', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({code: 'test'})
});
```

## Security Features Checklist

### Authentication & Authorization
- [x] Password minimum 12 characters with complexity
- [x] Account lockout after 5 failed attempts
- [x] Rate limiting on login/signup
- [x] Session management with remember me
- [x] Proper error messages (no user enumeration)

### API Security
- [x] Authentication middleware on all protected routes
- [x] Input validation with Zod schemas
- [x] NoSQL injection prevention
- [x] Rate limiting with proper headers
- [x] CORS configuration

### File Upload Security
- [x] File type validation
- [x] File size limits
- [x] Content validation
- [x] Filename sanitization
- [x] Dangerous extension blocking

### General Security
- [x] CSRF protection with tokens
- [x] Security headers (CSP, HSTS, etc.)
- [x] XSS prevention
- [x] Environment-based error logging
- [x] TypeScript type safety

## Security Monitoring

Monitor these in production:
1. Failed login attempts
2. Rate limit violations
3. CSRF token failures
4. File upload rejections
5. 401/403 responses

## Known Limitations

These require additional setup:
1. 2FA/MFA not yet implemented
2. OAuth providers not configured
3. Advanced monitoring needs external service
4. Database encryption needs configuration
5. Secret rotation needs automation

## Next Steps

1. Set up monitoring with Sentry or similar
2. Configure OAuth providers (Google, GitHub)
3. Implement 2FA with TOTP
4. Add security event logging
5. Schedule penetration testing