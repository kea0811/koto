import { SlackIntegration, SlackMessage, SlackOAuthResponse, SlackChannel, SlackRecipient, SlackBlock, SlackApiResponse, SlackApiChannel, SlackApiMember } from '@/lib/types/integration';

export class SlackService {
  private static readonly SLACK_API_URL = 'https://slack.com/api';
  private static readonly SLACK_OAUTH_URL = 'https://slack.com/oauth/v2/authorize';
  private static readonly SLACK_TOKEN_URL = 'https://slack.com/api/oauth.access';  // v1 endpoint

  /**
   * Generate Slack OAuth URL for user authorization
   */
  static getOAuthUrl(clientId: string, redirectUri: string, state: string): string {
    // Use only incoming-webhook scope which is the simplest
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      state: state,
      scope: 'incoming-webhook'  // Only request webhook permission
    });

    // Use OAuth v1 endpoint for incoming webhooks
    return `https://slack.com/oauth/authorize?${params.toString()}`;
  }

  /**
   * Exchange OAuth code for access token
   */
  static async exchangeCodeForToken(
    code: string,
    clientId: string,
    clientSecret: string,
    redirectUri: string
  ): Promise<SlackOAuthResponse> {
    const response = await fetch(this.SLACK_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: code,
        redirect_uri: redirectUri,
      }),
    });

    const data = await response.json();
    
    console.log('Slack OAuth token response:', JSON.stringify(data, null, 2));
    
    if (!data.ok) {
      throw new Error(`Slack OAuth failed: ${data.error}`);
    }

    return data as SlackOAuthResponse;
  }

  /**
   * Send a message to Slack channel or user
   */
  static async sendMessage(
    accessToken: string,
    message: SlackMessage
  ): Promise<boolean> {
    const response = await fetch(`${this.SLACK_API_URL}/chat.postMessage`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const data = await response.json();
    
    if (!data.ok) {
      console.error('Failed to send Slack message:', data.error);
      return false;
    }

    return true;
  }

  /**
   * Get list of channels the bot is a member of
   */
  static async getChannels(accessToken: string): Promise<SlackChannel[]> {
    const response = await fetch(`${this.SLACK_API_URL}/conversations.list`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    const data = await response.json();
    
    if (!data.ok) {
      throw new Error(`Failed to fetch channels: ${data.error}`);
    }

    const apiResponse = data as SlackApiResponse;
    return (apiResponse.channels || []).map((channel: SlackApiChannel) => ({
      id: channel.id,
      name: channel.name,
      isPrivate: channel.is_private,
      isMember: channel.is_member,
    }));
  }

  /**
   * Get list of users in the workspace
   */
  static async getUsers(accessToken: string): Promise<SlackRecipient[]> {
    const response = await fetch(`${this.SLACK_API_URL}/users.list`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    const data = await response.json();
    
    if (!data.ok) {
      throw new Error(`Failed to fetch users: ${data.error}`);
    }

    const apiResponse = data as SlackApiResponse;
    return (apiResponse.members || [])
      .filter((member: SlackApiMember) => !member.is_bot && !member.deleted)
      .map((member: SlackApiMember) => ({
        id: member.id,
        name: member.name,
        realName: member.real_name,
        email: member.profile?.email,
      }));
  }

  /**
   * Test the Slack connection
   */
  static async testConnection(accessToken: string): Promise<boolean> {
    const response = await fetch(`${this.SLACK_API_URL}/auth.test`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    const data = await response.json();
    return data.ok;
  }

  /**
   * Create rich Slack message blocks for translation notifications
   */
  static createTranslationNotificationBlocks(
    type: string,
    projectName: string,
    details: Record<string, unknown>
  ): SlackBlock[] {
    const blocks: SlackBlock[] = [];

    // Header
    blocks.push({
      type: 'header',
      text: {
        type: 'plain_text',
        text: `🌐 ${projectName} - Translation Update`,
        emoji: true,
      },
    });

    // Main content based on notification type
    switch (type) {
      case 'translation_added':
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*New translation added*\n*Key:* \`${details.key}\`\n*Language:* ${details.language}\n*Value:* "${details.value}"`,
          },
        });
        break;

      case 'translation_approved':
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `✅ *Translation approved*\n*Key:* \`${details.key}\`\n*Language:* ${details.language}\n*Approved by:* ${details.approvedBy}`,
          },
        });
        break;

      case 'key_added':
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `📝 *New key added*\n*Key:* \`${details.key}\`\n*Namespace:* ${details.namespace || 'default'}\n*Default value:* "${details.defaultValue}"`,
          },
        });
        break;

      case 'import_completed':
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `📥 *Import completed*\n*Format:* ${details.format}\n*Keys imported:* ${details.keysCount}\n*Languages:* ${Array.isArray(details.languages) ? details.languages.join(', ') : 'N/A'}`,
          },
        });
        break;

      case 'version_created':
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `🚀 *New version released: v${details.versionNumber}*\n*Type:* ${details.versionType}\n*Created by:* ${details.createdBy}`,
          },
        });
        
        // Add changelog details if available
        if (details.changelog) {
          let changeText = '*Latest changes:*\n';
          const changelog = details.changelog as Record<string, unknown>;
          
          // Handle single changelog entry
          if (changelog.action && typeof changelog.action === 'string') {
            // Format the action text
            const action = changelog.action.replace(/_/g, ' ');
            
            // Extract key from description or entity_data
            let key = '';
            if (changelog.description && typeof changelog.description === 'string') {
              // Extract key from descriptions like "Updated Spanish for key: dashboard.title"
              const keyMatch = changelog.description.match(/key:\s*([^\s]+)/);
              if (keyMatch) {
                key = keyMatch[1];
              }
            }
            
            // Fallback to entity_data or direct key field
            if (!key) {
              const entityData = changelog.entity_data as Record<string, unknown> | undefined;
              key = (entityData?.key || changelog.key || '') as string;
            }
            
            // Build the change text
            changeText += `• ${action.charAt(0).toUpperCase() + action.slice(1)}`;
            if (key) {
              changeText += `: \`${key}\``;
            }
            
            // Add language if available
            const entityData = changelog.entity_data as Record<string, unknown> | undefined;
            const language = entityData?.language || changelog.language;
            if (language && typeof language === 'string') {
              changeText += ` (${language})`;
            }
            
            changeText += '\n';
          }
          
          // Handle array of changelog entries (for multiple changes)
          else if (Array.isArray(details.changelog) && details.changelog.length > 0) {
            const maxEntries = 5; // Show up to 5 changes
            const changelogArray = details.changelog as Array<Record<string, unknown>>;
            const entriesToShow = changelogArray.slice(0, maxEntries);
            
            entriesToShow.forEach(change => {
              const action = typeof change.action === 'string' ? change.action.replace(/_/g, ' ') : '';
              
              // Extract key from description or entity_data
              let key = '';
              if (change.description && typeof change.description === 'string') {
                // Extract key from descriptions like "Updated Spanish for key: dashboard.title"
                const keyMatch = change.description.match(/key:\s*([^\s]+)/);
                if (keyMatch) {
                  key = keyMatch[1];
                }
              }
              
              // Fallback to entity_data or direct key field
              if (!key) {
                const entityData = change.entity_data as Record<string, unknown> | undefined;
                key = (entityData?.key || change.key || '') as string;
              }
              
              // Build the change text
              changeText += `• ${action.charAt(0).toUpperCase() + action.slice(1)}`;
              if (key) {
                changeText += `: \`${key}\``;
              }
              
              // Add language if available
              const entityData = change.entity_data as Record<string, unknown> | undefined;
              const language = entityData?.language || change.language;
              if (language && typeof language === 'string') {
                changeText += ` (${language})`;
              }
              
              changeText += '\n';
            });
            
            if (changelogArray.length > maxEntries) {
              changeText += `\n_...and ${changelogArray.length - maxEntries} more changes_\n`;
            }
          }
          
          blocks.push({
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: changeText,
            },
          });
        }
        break;

      case 'version_reverted':
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `⏪ *Version reverted*\n*New version:* v${details.newVersion}\n*Reverted to:* v${details.revertedToVersion}\n*Reverted by:* ${details.revertedBy}`,
          },
        });
        break;

      default:
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*${type.replace(/_/g, ' ')}*\n${JSON.stringify(details, null, 2)}`,
          },
        });
    }

    // Add context with timestamp
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `<!date^${Math.floor(Date.now() / 1000)}^{date_pretty} at {time}|${new Date().toISOString()}>`,
        },
      ],
    });

    // Add divider
    blocks.push({ type: 'divider' });

    return blocks;
  }

  /**
   * Send notification to Slack based on event type
   */
  static async sendNotification(
    integration: SlackIntegration,
    eventType: string,
    projectName: string,
    details: Record<string, unknown>
  ): Promise<boolean> {
    try {
      console.log(`SlackService.sendNotification called for ${eventType}`, {
        hasWebhook: !!integration.webhook?.url,
        hasAccessToken: !!integration.accessToken,
        channels: integration.channels?.length || 0,
        recipients: integration.recipients?.length || 0
      });

      const blocks = this.createTranslationNotificationBlocks(
        eventType,
        projectName,
        details
      );

      // If we have a webhook URL, use that (simpler approach)
      if (integration.webhook?.url) {
        console.log(`Sending to webhook URL: ${integration.webhook.url}`);
        const response = await fetch(integration.webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            blocks: blocks,
            text: `${projectName} - ${eventType.replace(/_/g, ' ')}`, // Fallback text
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Failed to send webhook notification:', response.status, errorText);
          return false;
        }
        console.log('Successfully sent Slack webhook notification');
        return true;
      }

      // Otherwise use OAuth access token
      const accessToken = integration.accessToken;
      if (!accessToken) {
        console.error('No access token available for Slack integration');
        return false;
      }

      // Send to configured channels
      const channels = integration.notificationSettings?.channels || integration.channels || [];
      for (const channel of channels) {
        const channelId = typeof channel === 'string' ? channel : channel.id;
        if (channelId) {
          await this.sendMessage(accessToken, {
            channel: channelId,
            blocks: blocks,
            text: `${projectName} - ${eventType.replace(/_/g, ' ')}`, // Fallback text
          });
        }
      }

      // Send to configured users
      const recipients = integration.notificationSettings?.recipients || integration.recipients || [];
      for (const recipient of recipients) {
        const recipientId = typeof recipient === 'string' ? recipient : recipient.id;
        if (recipientId) {
          await this.sendMessage(accessToken, {
            channel: recipientId, // DM to user
            blocks: blocks,
            text: `${projectName} - ${eventType.replace(/_/g, ' ')}`,
          });
        }
      }

      // If no specific channels or recipients, try to send to the default channel
      if (channels.length === 0 && recipients.length === 0) {
        // Try to send to incoming webhook channel if available
        const defaultChannel = integration.webhook?.channel || integration.channel;
        if (defaultChannel && accessToken) {
          await this.sendMessage(accessToken, {
            channel: defaultChannel,
            blocks: blocks,
            text: `${projectName} - ${eventType.replace(/_/g, ' ')}`,
          });
        }
      }

      return true;
    } catch (error) {
      console.error('Failed to send Slack notification:', error);
      return false;
    }
  }
}