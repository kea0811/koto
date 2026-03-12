# Fix the 503 Error - Connect Slack in 3 Minutes

The 503 error means Slack credentials are missing. Here's the fastest way to fix it:

## Option 1: Quick Test (Just to see it work)

Add these TEST credentials to your `.env.local` file:

```bash
# Add to the end of /Users/erankhoo/Desktop/Projects/koto/.env.local
SLACK_CLIENT_ID=1234567890.1234567890123
SLACK_CLIENT_SECRET=test1234567890abcdef1234567890ab
SLACK_SIGNING_SECRET=test1234567890abcdef1234567890ab
```

Then restart your server:
```bash
# Ctrl+C to stop, then:
npm run dev
```

**Note**: This will get past the 503 error but Slack OAuth won't actually work without real credentials.

## Option 2: Get Real Slack Credentials (Recommended)

### 1. Create Slack App (1 minute)
- Go to: https://api.slack.com/apps
- Click green **"Create New App"** button
- Choose **"From scratch"**
- Name: **"Koto Dev"**
- Pick your workspace → **Create App**

### 2. Copy Credentials (30 seconds)
You're now in **Basic Information**. Find **App Credentials**:

```
Client ID:     [Copy this - looks like: 5836856168420.7625492043412]
Client Secret: [Click "Show" → Copy the 32-character string]
```

### 3. Add Redirect URL (30 seconds)
- Left sidebar → **"OAuth & Permissions"**
- Find **"Redirect URLs"** section
- Click **"Add New Redirect URL"**
- Paste: `http://localhost:3000/api/integrations/slack/callback`
- Click **"Add"** → **"Save URLs"**

### 4. Add Scopes (30 seconds)
Still in **"OAuth & Permissions"**:
- Find **"Scopes"** → **"Bot Token Scopes"**
- Click **"Add an OAuth Scope"**
- Add: `chat:write`, `channels:read`, `users:read`, `team:read`

### 5. Update .env.local (30 seconds)
Replace the test values with your real ones:

```bash
# In /Users/erankhoo/Desktop/Projects/koto/.env.local
SLACK_CLIENT_ID=YOUR_ACTUAL_CLIENT_ID_HERE
SLACK_CLIENT_SECRET=YOUR_ACTUAL_SECRET_HERE
SLACK_SIGNING_SECRET=YOUR_ACTUAL_SIGNING_SECRET_HERE
```

### 6. Restart & Test
```bash
npm run dev
```

Now when you click "Connect Slack" it will redirect you to Slack's OAuth page!

## Verify It's Working

Run this to check your setup:
```bash
node scripts/check-slack-setup.js
```

You should see:
```
✅ SLACK_CLIENT_ID: 5836856168420...
✅ SLACK_CLIENT_SECRET: test****
✅ SLACK_REDIRECT_URI: http://localhost:300...
```

## Still Having Issues?

The 503 error response includes:
- `error`: Tells you what's missing
- `instructions`: Links to Slack app creation

This is working correctly - it's preventing crashes and guiding you to the solution!