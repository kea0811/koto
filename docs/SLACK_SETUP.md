# Slack Integration Setup Guide

## Step 1: Create a Slack App

1. Go to [https://api.slack.com/apps](https://api.slack.com/apps)
2. Click "Create New App"
3. Choose "From scratch"
4. Enter your app name (e.g., "Koto Notifications")
5. Select your Slack workspace

## Step 2: Configure OAuth & Permissions

1. In your app settings, go to "OAuth & Permissions" in the sidebar
2. Add the following **Bot Token Scopes**:
   - `chat:write` - Send messages as the app
   - `channels:read` - View basic channel info
   - `users:read` - View people in the workspace
   - `team:read` - View team info

3. Add the following **User Token Scopes** (if needed):
   - `channels:read` - View basic channel info
   - `chat:write` - Send messages

## Step 3: Set Redirect URLs

1. Still in "OAuth & Permissions"
2. Under "Redirect URLs", add:
   - For development: `http://localhost:3000/api/integrations/slack/callback`
   - For production: `https://your-domain.com/api/integrations/slack/callback`

## Step 4: Get Your Credentials

1. Go to "Basic Information" in the sidebar
2. Under "App Credentials", copy:
   - **Client ID**: Starts with numbers like `5836856168420.7625492043412`
   - **Client Secret**: A 32-character string
   - **Signing Secret**: Another 32-character string

## Step 5: Configure Environment Variables

Add these to your `.env.local` file:

```env
# Slack Integration
SLACK_CLIENT_ID=your_client_id_here
SLACK_CLIENT_SECRET=your_client_secret_here
SLACK_SIGNING_SECRET=your_signing_secret_here
SLACK_REDIRECT_URI=http://localhost:3000/api/integrations/slack/callback
```

## Step 6: Install App to Workspace (Optional)

If you want to test immediately:
1. Go to "Install App" in the sidebar
2. Click "Install to Workspace"
3. Review and allow the permissions

## Step 7: Restart Your Development Server

After adding the environment variables:

```bash
# Stop the current server (Ctrl+C)
# Then restart:
npm run dev
```

## Testing the Integration

1. Navigate to your project's integrations page
2. Click "Connect Slack"
3. Authorize the app in your Slack workspace
4. Select channels and configure notifications

## Troubleshooting

### 500 Error on Connect
- Ensure all environment variables are set correctly
- Check that the redirect URL matches exactly
- Verify your Slack app is not in a restricted state

### OAuth Error
- Confirm redirect URLs are added in Slack app settings
- Check that client ID and secret are correct
- Ensure your workspace allows app installations

### No Channels Appearing
- Verify the bot has been added to channels
- Check that you have the correct scopes configured
- Try reinstalling the app to your workspace

## Security Notes

- Never commit your `.env.local` file to version control
- Rotate your Client Secret if it's ever exposed
- Use HTTPS in production for redirect URLs
- Consider implementing request signing verification