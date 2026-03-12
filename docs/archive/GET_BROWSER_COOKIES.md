# How to Get Browser Cookies for Testing

## Steps to get the correct cookies:

1. **Open Chrome Developer Tools** on the Koto dashboard page
   - Press F12 or right-click and select "Inspect"

2. **Go to the Network tab**

3. **Make an edit to a translation in the dashboard** (any small change)

4. **Find the PUT request** to `/api/translations/keys` in the Network tab

5. **Click on the request** and go to the **Headers** tab

6. **Look for the "Cookie" header** in the Request Headers section

7. **Copy ALL the cookies** (there should be multiple, not just the auth token)

The cookies should include:
- `sb-fugutkfexwbclifcdutf-auth-token` (the Supabase auth token)
- `next-auth.session-token` or similar Next.js auth cookies
- `csrf-token`
- Possibly others

## Testing with correct cookies:

Once you have the complete cookie string, test like this:

```bash
curl 'https://mercy-ap-fog-race.trycloudflare.com/api/translations/keys' \
  -X 'PUT' \
  -H 'Content-Type: application/json' \
  -H 'Cookie: [PASTE YOUR COMPLETE COOKIE STRING HERE]' \
  -d '{"keyId":"68b66aef7dfaddda815cba5d","languageCode":"fr","translation":"TEST VALUE"}'
```

## Why your current cookie isn't working:

Your current auth token has corrupted dates:
- `last_sign_in_at: "2005-09-05"` (should be 2025)
- `updated_at: "2005-09-05"` (should be 2025)

This makes the server think the token is 20 years old and expired.

## Alternative: Use the browser's built-in copy feature

In Chrome DevTools Network tab:
1. Right-click on the PUT request
2. Select "Copy" > "Copy as cURL"
3. This will give you the exact curl command with all headers and cookies