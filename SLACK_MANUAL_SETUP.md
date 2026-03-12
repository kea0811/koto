# Alternative: Manual Slack Webhook Setup

Since OAuth is having issues, here's how to manually set up Slack notifications:

## Option 1: Create Incoming Webhook Directly

1. **Go to your Slack workspace**: https://api.slack.com/apps/A09DAJW7S6M/incoming-webhooks
2. **Turn on "Activate Incoming Webhooks"** toggle
3. **Click "Add New Webhook to Workspace"**
4. **Choose a channel** where notifications will be posted
5. **Copy the Webhook URL** (looks like: https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX)

## Option 2: Use Slack App Manifest

Your app might need to be recreated with proper permissions. Here's a working manifest:

```yaml
display_information:
  name: Koto Notifications
  description: Translation management notifications
  background_color: "#4A154B"
features:
  bot_user:
    display_name: Koto Bot
    always_online: false
oauth_config:
  redirect_urls:
    - https://coffee-sectors-mit-fee.trycloudflare.com/api/integrations/slack/callback
  scopes:
    bot:
      - channels:read
      - chat:write
      - incoming-webhook
settings:
  org_deploy_enabled: false
  socket_mode_enabled: false
  token_rotation_enabled: false
```

## Option 3: Create New Slack App from Scratch

1. Go to https://api.slack.com/apps
2. Click "Create New App"
3. Choose **"From an app manifest"**
4. Select your workspace
5. Paste the manifest above
6. Review and create
7. Get new Client ID and Secret
8. Update your .env.local

## Quick Test with Webhook

If you have a webhook URL, test it:

```bash
curl -X POST -H 'Content-type: application/json' \
--data '{"text":"Hello from Koto!"}' \
YOUR_WEBHOOK_URL
```

## Temporary Workaround

For now, you can manually add a webhook URL to test the integration:

1. Get a webhook URL from Slack (Option 1 above)
2. We can create a simplified integration that uses just the webhook
3. This bypasses OAuth completely

Would you like to proceed with the manual webhook approach instead?