# Add User Scopes to Your Slack App

## The Problem
Your Slack app doesn't have the user scopes we're requesting configured.

## Quick Fix (2 minutes)

### 1. Go to OAuth & Permissions
Direct link: https://api.slack.com/apps/A09DAJW7S6M/oauth

### 2. Add User Token Scopes
Scroll down to **"User Token Scopes"** section (below Bot Token Scopes).

Click **"Add an OAuth Scope"** and add these scopes:
- `channels:read` - View basic channel info
- `chat:write` - Post messages
- `users:read` - View people in workspace
- `team:read` - View team information
- `identity.basic` - View user's identity
- `identity.email` - View user's email

### 3. Save Changes
After adding all scopes, they should automatically save.

## Alternative: Use Simpler Scopes

If some scopes aren't available, let's use a minimal set. Update the code:

In `/lib/services/slack.service.ts`:
```typescript
const userScopes = [
  'channels:read',
  'chat:write',
  'identity.basic'
].join(',');
```

## Option 3: Use Bot Scopes Instead

If you prefer, we can go back to bot scopes but you'll need to:
1. Add a bot user to your app
2. Configure bot scopes instead

Let me know which approach you prefer!

## Visual Guide

Your OAuth & Permissions page should show:

```
OAuth & Permissions
───────────────────────────────────

Bot Token Scopes
[Current bot scopes if any]

User Token Scopes              ← Add scopes here!
• channels:read
• chat:write  
• users:read
• team:read
• identity.basic
• identity.email
```

## After Adding Scopes

1. The scopes save automatically
2. Try "Connect Slack" again
3. It should work now!