# Cloudflare Tunnel Setup for Slack OAuth

## Quick Setup (2 minutes)

### 1. Install Cloudflare Tunnel
```bash
# macOS
brew install cloudflare/cloudflare/cloudflared

# Or download directly
# Visit: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/
```

### 2. Start Tunnel to Your Local App
```bash
# Run this in your project directory
cloudflared tunnel --url http://localhost:3000
```

You'll see output like:
```
2024-01-30T10:00:00Z INF +--------------------------------------------------------------------------------------------+
2024-01-30T10:00:00Z INF |  Your quick tunnel has been created! Visit it at:                                        |
2024-01-30T10:00:00Z INF |  https://example-random-name.trycloudflare.com                                          |
2024-01-30T10:00:00Z INF +--------------------------------------------------------------------------------------------+
```

### 3. Update Your .env.local
Copy your tunnel URL and update:
```env
# Update these with your Cloudflare tunnel URL
SLACK_REDIRECT_URI=https://example-random-name.trycloudflare.com/api/integrations/slack/callback
NEXT_PUBLIC_APP_URL=https://example-random-name.trycloudflare.com
```

### 4. Update Slack App Settings
1. Go to: https://api.slack.com/apps/A09DAJW7S6M/oauth
2. In "Redirect URLs", add:
   ```
   https://example-random-name.trycloudflare.com/api/integrations/slack/callback
   ```
3. Click "Add" → "Save URLs"

### 5. Restart Your Dev Server
```bash
# Ctrl+C to stop, then:
npm run dev
```

## Important Notes

⚠️ **Keep cloudflared running** - The tunnel needs to stay active
⚠️ **URL changes** - Free tunnels get new URLs each time. Update .env.local and Slack when restarting
⚠️ **Use your actual URL** - Replace `example-random-name` with your actual tunnel subdomain

## Testing Your Setup

1. Visit your tunnel URL: `https://your-tunnel.trycloudflare.com`
2. Navigate to a project's integrations page
3. Click "Connect Slack"
4. You should see Slack's OAuth page!

## Permanent Tunnel (Optional)

For a permanent URL, create a named tunnel:
```bash
# Login to Cloudflare
cloudflared tunnel login

# Create named tunnel
cloudflared tunnel create koto-dev

# Run with config
cloudflared tunnel run koto-dev
```

## Troubleshooting

**"Invalid redirect_uri" error?**
- Make sure the URL in Slack matches EXACTLY (including https://)
- Check that .env.local has been updated and server restarted

**"Connection refused" error?**
- Ensure your Next.js app is running on port 3000
- Check that cloudflared is still running

**"Not found" error?**
- Verify the tunnel URL is correct
- Make sure you're using the full path including /api/integrations/slack/callback