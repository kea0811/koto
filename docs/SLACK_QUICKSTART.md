# Slack Integration Quick Start (5 minutes)

## Step 1: Create Slack App (2 min)
1. Open https://api.slack.com/apps
2. Click **"Create New App"** (green button)
3. Choose **"From scratch"**
4. App Name: **"Koto Dev"** (or any name)
5. Pick your workspace → **Create App**

## Step 2: Get Credentials (30 sec)
In your new app's page:
1. You're now in **Basic Information**
2. Scroll to **App Credentials**
3. Copy these values:

```
Client ID:     [Shows like: 5836856168420.7625492043412]
Client Secret: [Click "Show" → Copy the 32-char string]
Signing Secret: [Copy this 32-char string]
```

## Step 3: Add OAuth Redirect (1 min)
1. Left sidebar → Click **"OAuth & Permissions"**
2. Scroll to **"Redirect URLs"**
3. Click **"Add New Redirect URL"**
4. Paste: `http://localhost:3000/api/integrations/slack/callback`
5. Click **"Add"** → **"Save URLs"**

## Step 4: Add Bot Scopes (1 min)
Still in **"OAuth & Permissions"**:
1. Scroll to **"Scopes"**
2. Under **"Bot Token Scopes"**, click **"Add an OAuth Scope"**
3. Add these 4 scopes:
   - `chat:write`
   - `channels:read` 
   - `users:read`
   - `team:read`

## Step 5: Update Your .env.local (30 sec)

Open `/Users/erankhoo/Desktop/Projects/koto/.env.local` and update:

```env
# Replace with your actual values from Step 2
SLACK_CLIENT_ID=5836856168420.7625492043412
SLACK_CLIENT_SECRET=abcd1234efgh5678ijkl9012mnop3456
SLACK_SIGNING_SECRET=qrst4567uvwx8901yzab2345cdef6789
```

## Step 6: Restart & Connect (30 sec)
```bash
# In your terminal (Ctrl+C to stop, then):
npm run dev
```

Navigate to: http://localhost:3000/projects/[your-project]/integrations
Click **"Connect Slack"** → Authorize → Done! 🎉

---

## Example .env.local Entry
```env
# These are EXAMPLE values - replace with your real ones
SLACK_CLIENT_ID=4927650381947.6829473650284
SLACK_CLIENT_SECRET=8f7a9c4b2e6d3a5c8b9e7f4a2d6c9b8e
SLACK_SIGNING_SECRET=3d8e9f2a5c7b1e4d6a9c3f8e2b5d7a9c
SLACK_REDIRECT_URI=http://localhost:3000/api/integrations/slack/callback
```

## Troubleshooting

**"Invalid redirect URI" error?**
- Make sure the redirect URL in Slack EXACTLY matches: `http://localhost:3000/api/integrations/slack/callback`
- No trailing slash, must be http (not https) for localhost

**Still getting 500 error?**
- Did you restart the dev server after adding env vars?
- Check for typos in the Client ID/Secret
- Run: `node scripts/check-slack-setup.js` to verify

**"Token invalid" error?**
- Your Client Secret might have been copied incorrectly
- Go back to Slack app settings and copy it again