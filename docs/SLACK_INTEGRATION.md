# Slack Integration Setup Guide

This guide will help you set up Slack integration for your Koto translation management system.

## Features

- 🔔 Real-time notifications for translation events
- 📨 Send notifications to channels or direct messages
- ⚙️ Configurable notification events
- 🎨 Rich message formatting with blocks
- 🔒 Secure OAuth 2.0 authentication

## Prerequisites

1. A Slack workspace where you have admin permissions
2. Koto application running locally or deployed
3. MongoDB database configured

## Step 1: Create a Slack App

1. Go to [https://api.slack.com/apps](https://api.slack.com/apps)
2. Click "Create New App"
3. Choose "From scratch"
4. Enter app name: "Koto Translations"
5. Select your workspace
6. Click "Create App"

## Step 2: Configure OAuth & Permissions

1. In your Slack app settings, go to "OAuth & Permissions"
2. Add the following **Bot Token Scopes**:
   - `channels:read` - View basic channel info
   - `chat:write` - Send messages as bot
   - `users:read` - View users in workspace
   - `users:read.email` - View email addresses
   - `incoming-webhook` - Post messages to specific channels
   - `commands` - Add slash commands (optional)
   - `team:read` - View team info

3. Add the following **User Token Scopes**:
   - `identity.basic` - View user's identity
   - `identity.email` - View user's email

## Step 3: Configure Redirect URLs

1. Still in "OAuth & Permissions"
2. Add a Redirect URL:
   - For local development: `http://localhost:3000/api/integrations/slack/callback`
   - For production: `https://your-domain.com/api/integrations/slack/callback`
3. Save URLs

## Step 4: Get Your App Credentials

1. Go to "Basic Information" in your Slack app settings
2. Find your credentials:
   - **Client ID**: Copy this value
   - **Client Secret**: Copy this value (keep it secure!)
   - **Signing Secret**: Copy this value (for webhook verification)

## Step 5: Configure Koto Environment Variables

Add the following to your `.env.local` file:

```env
# Slack Integration
SLACK_CLIENT_ID=your_client_id_here
SLACK_CLIENT_SECRET=your_client_secret_here
SLACK_REDIRECT_URI=http://localhost:3000/api/integrations/slack/callback
SLACK_SIGNING_SECRET=your_signing_secret_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Step 6: Install the App to Your Workspace

1. In Slack app settings, go to "Install App"
2. Click "Install to Workspace"
3. Review permissions and click "Allow"

## Step 7: Connect Slack in Koto

1. Navigate to your project in Koto
2. Go to "Integrations" page (`/projects/[slug]/integrations`)
3. Click "Connect Slack" button
4. Authorize the app in Slack
5. You'll be redirected back to Koto with Slack connected

## Usage

### Configuring Notifications

Once connected, you can:
- Toggle notifications on/off
- Select which events trigger notifications
- Choose channels to receive notifications
- Add users for direct message notifications

### Supported Events

- **Translation Added**: When a new translation is added
- **Translation Updated**: When a translation is modified
- **Translation Approved**: When a translation is approved
- **Translation Rejected**: When a translation is rejected
- **Key Added**: When a new translation key is created
- **Key Deleted**: When a translation key is removed
- **Comment Added**: When someone comments on a translation
- **Member Joined**: When a new member joins the project
- **Import Completed**: When translations are imported
- **Export Completed**: When translations are exported

### Message Format

Notifications are sent as rich Slack messages with:
- Project name and event type
- Relevant details (key, language, value, etc.)
- Timestamp
- Visual indicators (emojis and colors)

## Troubleshooting

### "Slack integration not configured" Error
- Ensure all environment variables are set correctly
- Restart your Next.js development server

### OAuth Callback Fails
- Verify redirect URL matches exactly in both Slack app and environment variables
- Check that Client ID and Secret are correct
- Ensure MongoDB is running and accessible

### Notifications Not Sending
- Check that the integration is active (toggle switch on)
- Verify notification events are enabled
- Check that channels/users are configured
- Look for errors in server logs

### Permission Errors
- Ensure all required scopes are added to your Slack app
- Reinstall the app to workspace if you added new scopes
- Check that the bot is a member of target channels

## Security Considerations

1. **Keep secrets secure**: Never commit Client Secret or Signing Secret to version control
2. **Use HTTPS in production**: OAuth flow requires secure connections
3. **Validate webhooks**: Always verify Slack webhook signatures
4. **Limit scopes**: Only request permissions your app actually needs
5. **Regular token rotation**: Consider rotating tokens periodically

## API Reference

### Connect Slack
```
GET /api/integrations/slack/connect?projectId={projectId}
```
Initiates OAuth flow

### OAuth Callback
```
GET /api/integrations/slack/callback?code={code}&state={state}
```
Handles OAuth callback from Slack

### Get Integrations
```
GET /api/integrations/slack?projectId={projectId}
```
Returns list of Slack integrations for a project

### Update Integration
```
PUT /api/integrations/slack
Body: {
  integrationId: string,
  notificationSettings?: object,
  isActive?: boolean
}
```
Updates integration settings

### Delete Integration
```
DELETE /api/integrations/slack?integrationId={integrationId}
```
Removes Slack integration

## Extending the Integration

The Slack integration can be extended with:
- Slash commands for quick actions
- Interactive messages with buttons
- Scheduled reports
- Custom notification templates
- Workflow automations

## Support

For issues or questions about Slack integration:
1. Check the troubleshooting section above
2. Review Slack API documentation
3. Open an issue on the Koto GitHub repository