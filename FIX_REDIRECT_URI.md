# Fix Slack Redirect URI Error

## The Problem
Slack is rejecting the redirect because the URL isn't added to your app settings.

## Quick Fix (1 minute)

1. **Go to your Slack app settings**:
   - Direct link: https://api.slack.com/apps/A09DAJW7S6M/oauth
   - Or go to https://api.slack.com/apps → Click your app → "OAuth & Permissions"

2. **Find "Redirect URLs" section** (it's usually in the middle of the page)

3. **Add this EXACT URL**:
   ```
   http://localhost:3000/api/integrations/slack/callback
   ```
   
   ⚠️ **IMPORTANT**: Copy and paste exactly - no trailing slash, no https, exactly as shown!

4. **Click "Add" then "Save URLs"**

5. **Try again** - Click "Connect Slack" in your app

## Common Mistakes to Avoid

❌ **WRONG URLs**:
- `https://localhost:3000/api/integrations/slack/callback` (https instead of http)
- `http://localhost:3000/api/integrations/slack/callback/` (trailing slash)
- `http://localhost:3000/api/integrations/slack` (missing /callback)
- `localhost:3000/api/integrations/slack/callback` (missing http://)

✅ **CORRECT URL**:
- `http://localhost:3000/api/integrations/slack/callback`

## Visual Guide

In your Slack app OAuth settings:

```
OAuth & Permissions
───────────────────────────────────
Redirect URLs
Add URLs that your app will redirect users to after they authorize with Slack.

[Add New Redirect URL]

Your redirect URLs:
• http://localhost:3000/api/integrations/slack/callback  [Remove]

[Save URLs]
```

## Still Not Working?

1. **Check for typos** - Even a single character difference will cause this error
2. **Clear browser cache** - Sometimes old OAuth attempts are cached
3. **Check multiple redirect URLs** - If you added multiple, make sure one matches exactly

## Alternative: Use ngrok (if localhost issues persist)

If localhost continues to have issues:
1. Install ngrok: `npm install -g ngrok`
2. Run: `ngrok http 3000`
3. Use the ngrok URL in both Slack and .env.local:
   ```
   SLACK_REDIRECT_URI=https://abc123.ngrok.io/api/integrations/slack/callback
   ```
4. Add the ngrok URL to Slack's redirect URLs