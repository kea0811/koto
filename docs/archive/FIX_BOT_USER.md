# Fix: Add Bot User to Your Slack App

## The Problem
Your Slack app needs a bot user to send messages and interact with your workspace.

## Quick Fix (1 minute)

### 1. Go to Your Slack App Settings
- Direct link: https://api.slack.com/apps/A09DAJW7S6M/app-home
- Or: https://api.slack.com/apps → Click your app → "App Home" in sidebar

### 2. Add App Display Name (Bot User)
In the **App Home** page:

1. Look for **"App Display Name"** section
2. Click **"Edit"** button
3. Fill in:
   - **Display Name (Bot Name)**: `Koto Bot`
   - **Default username**: `koto-bot`
4. Click **"Save"**

### 3. Add OAuth Scopes for Bot
Go to **"OAuth & Permissions"** (https://api.slack.com/apps/A09DAJW7S6M/oauth):

Under **"Bot Token Scopes"**, make sure you have:
- `chat:write` - Send messages as bot
- `channels:read` - View basic channel info
- `users:read` - View people in workspace  
- `team:read` - View team info

If any are missing, click **"Add an OAuth Scope"** and add them.

### 4. Reinstall Your App (if needed)
After adding the bot user, you might see a yellow banner saying "reinstall your app".
If you see this:
1. Click the **"reinstall your app"** link in the banner
2. Or go to **"Install App"** in sidebar
3. Click **"Reinstall to Workspace"**

### 5. Try Connecting Again
Now go back to your integration page and click **"Connect Slack"** again!

## Visual Guide

Your App Home should look like this after configuration:

```
App Display Name
Your app's bot user is named: Koto Bot
Default username: koto-bot
[Edit]

Show Tabs
☑ Home Tab
☑ Messages Tab
```

## Alternative: Use User Token Instead

If you don't want a bot user, you can modify the OAuth URL to use user scopes instead:

In `/lib/services/slack.service.ts`, change:
```typescript
// From:
const scope = 'bot';

// To:
const scope = 'channels:read,chat:write,users:read,team:read';
```

But having a bot user is recommended for better functionality!

## Still Having Issues?

Make sure:
1. ✅ Bot user has a display name and username
2. ✅ All required scopes are added
3. ✅ App is reinstalled after changes
4. ✅ Redirect URL matches exactly in Slack settings