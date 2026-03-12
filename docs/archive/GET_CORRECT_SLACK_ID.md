# Get Your Correct Slack Client ID

## The Problem
Your current Client ID `A09DAJW7S6M` is actually the **App ID**, not the Client ID.

## How to Get the Correct Client ID

1. **Go to your Slack app**: https://api.slack.com/apps
2. Click on your app (likely named "Koto Dev" or similar)
3. In the left sidebar, click **"Basic Information"**
4. Scroll to **"App Credentials"** section
5. You'll see these fields:

```
App ID:         A09DAJW7S6M         ← This is what you have now (WRONG)
Client ID:      7854639201745.7865432098765  ← This is what you need (RIGHT)
Client Secret:  [Your 32-char secret]
Signing Secret: [Your 32-char signing secret]
Verification Token: [Deprecated - ignore this]
```

## The Correct Format

- **App ID**: Short alphanumeric (e.g., `A09DAJW7S6M`) - NOT what we need
- **Client ID**: Numbers.Numbers format (e.g., `7854639201745.7865432098765`) - THIS is what we need!

## Fix Your .env.local

Update your `.env.local` with the correct Client ID:

```env
# WRONG (App ID):
SLACK_CLIENT_ID=A09DAJW7S6M

# RIGHT (Client ID):
SLACK_CLIENT_ID=7854639201745.7865432098765  # Replace with your actual Client ID
```

## Visual Guide

In your Slack App dashboard, it looks like this:

```
App Credentials
───────────────────────────────────
App ID          A09DAJW7S6M
Client ID       7854639201745.7865432098765  ← Copy THIS one!
Client Secret   [Show] **********************
Signing Secret  3a0e82aafa685d2eddeb069ff75f08b9
```

## After Updating

1. Save `.env.local` with the correct Client ID
2. Restart your dev server:
   ```bash
   # Ctrl+C to stop, then:
   npm run dev
   ```
3. Try "Connect Slack" again

The error should be fixed!