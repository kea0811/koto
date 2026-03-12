import { connectToDatabase } from '@/lib/mongodb';
import { SlackService } from './slack.service';
import { SlackIntegration, SlackNotificationSettings } from '@/lib/types/integration';
import { ObjectId } from 'mongodb';

export type NotificationEvent = 
  | 'translation_added'
  | 'translation_updated'
  | 'translation_approved'
  | 'translation_rejected'
  | 'key_added'
  | 'key_deleted'
  | 'comment_added'
  | 'member_joined'
  | 'import_completed'
  | 'export_completed'
  | 'version_created'
  | 'version_reverted';

// Base integration document structure from MongoDB
interface BaseIntegrationDocument {
  _id?: ObjectId;
  project_id?: string;
  projectId?: string;
  type: string;
  enabled?: boolean;
  isActive?: boolean;
  created_at?: Date;
  createdAt?: Date;
  updated_at?: Date;
  updatedAt?: Date;
}

// Slack integration document structure
interface SlackIntegrationDocument extends BaseIntegrationDocument {
  type: 'slack';
  access_token?: string;
  accessToken?: string;
  webhook_url?: string;
  webhookUrl?: string;
  webhook_config_url?: string;
  webhookConfigUrl?: string;
  workspace_id?: string;
  workspaceId?: string;
  workspace_name?: string;
  workspaceName?: string;
  teamId?: string;
  teamName?: string;
  bot_user_id?: string;
  botUserId?: string;
  channel?: string;
  channelName?: string;
  channels?: Array<string | { id: string; name: string; [key: string]: unknown }>;
  recipients?: Array<string | { id: string; name: string; [key: string]: unknown }>;
  notificationSettings?: {
    enabled: boolean;
    events?: Record<string, boolean>;
    channels?: Array<string | { id: string; name: string; [key: string]: unknown }>;
    recipients?: Array<string | { id: string; name: string; [key: string]: unknown }>;
    [key: string]: unknown;
  };
  notification_settings?: {
    enabled: boolean;
    events?: Record<string, boolean>;
    channels?: Array<string | { id: string; name: string; [key: string]: unknown }>;
    recipients?: Array<string | { id: string; name: string; [key: string]: unknown }>;
    [key: string]: unknown;
  };
}

// Webhook integration document structure
interface WebhookIntegrationDocument extends BaseIntegrationDocument {
  type: 'webhook';
  webhook_url?: string;
  webhookUrl?: string;
  secret?: string;
}

// Union type for all integration documents
type IntegrationDocument = SlackIntegrationDocument | WebhookIntegrationDocument;

// Enhanced notification payload with better typing for details
interface NotificationDetails {
  key?: string;
  language?: string;
  value?: string;
  namespace?: string;
  defaultValue?: string;
  format?: string;
  keysCount?: number;
  languages?: string[];
  versionNumber?: string;
  versionType?: string;
  changelog?: Record<string, unknown> | Array<Record<string, unknown>>;
  newVersion?: string;
  revertedToVersion?: string;
  addedBy?: string;
  approvedBy?: string;
  importedBy?: string;
  exportedBy?: string;
  createdBy?: string;
  revertedBy?: string;
  [key: string]: unknown;
}

interface NotificationPayload {
  projectId: string;
  projectName: string;
  event: NotificationEvent;
  details: NotificationDetails;
  userId?: string;
  timestamp?: Date;
}

export class NotificationService {
  /**
   * Send notification to all active integrations for a project
   */
  static async sendNotification(payload: NotificationPayload): Promise<void> {
    try {
      const { db } = await connectToDatabase();
      
      console.log(`Sending ${payload.event} notification for project ${payload.projectId}`);
      
      // Get all active integrations for the project
      // First check regular integrations with various field names
      const integrations = await db.collection<IntegrationDocument>('integrations')
        .find({
          $or: [
            { project_id: payload.projectId },
            { projectId: payload.projectId }
          ],
          type: 'slack',
          // Don't filter by enabled/isActive here - check it later to be more flexible
        })
        .toArray();
      
      // Also check Slack OAuth integrations
      const slackIntegrations = await db.collection<SlackIntegrationDocument>('slack_integrations')
        .find({
          project_id: payload.projectId,
          $or: [
            { enabled: true },
            { enabled: { $ne: false } },  // Default to enabled if field doesn't exist
            { enabled: { $exists: false } }  // Include if field doesn't exist at all
          ]
        })
        .toArray();
      
      console.log(`Found ${integrations.length} integrations and ${slackIntegrations.length} slack_integrations`);
      
      // Combine and format all integrations
      const allIntegrations = [
        ...integrations,
        ...slackIntegrations.map(si => ({
          ...si,
          type: 'slack' as const,
          isActive: true,
          notificationSettings: si.notification_settings || si.notificationSettings
        }))
      ];

      console.log(`Processing ${allIntegrations.length} total integrations for notification`);

      // Process each integration
      const promises = allIntegrations.map(async (integration) => {
        try {
          switch (integration.type) {
            case 'slack':
              await this.sendSlackNotification(integration as SlackIntegrationDocument, payload);
              break;
            case 'webhook':
              await this.sendWebhookNotification(integration as WebhookIntegrationDocument, payload);
              break;
          }
        } catch (error) {
          console.error(`Failed to send ${integration.type} notification:`, error);
        }
      });

      await Promise.allSettled(promises);
    } catch (error) {
      console.error('Failed to send notifications:', error);
    }
  }

  /**
   * Send Slack notification
   */
  private static async sendSlackNotification(
    integration: SlackIntegrationDocument,
    payload: NotificationPayload
  ): Promise<void> {
    console.log(`Processing Slack integration for ${payload.event}:`, {
      has_access_token: !!integration.access_token || !!integration.accessToken,
      has_webhook: !!integration.webhook_url || !!integration.webhookUrl,
      notificationSettings: integration.notificationSettings,
      notification_settings: integration.notification_settings
    });

    // Check if we have access token for OAuth integration (check both naming conventions)
    const hasAccessToken = Boolean(integration.access_token || integration.accessToken);
    const hasWebhook = Boolean(integration.webhook_url || integration.webhookUrl);
    
    if (!hasAccessToken && !hasWebhook) {
      console.log('Skipping Slack notification - no access token or webhook URL');
      return;
    }

    // Get notification settings from various possible fields
    const notificationSettings = integration.notificationSettings || integration.notification_settings;
    
    // Check if integration is explicitly disabled (only skip if explicitly set to false)
    const isDisabled = integration.enabled === false || 
                       integration.isActive === false || 
                       notificationSettings?.enabled === false;
    
    if (isDisabled) {
      console.log('Skipping Slack notification - integration or notifications disabled');
      return;
    }

    // Map event to notification settings key
    const eventKey = this.mapEventToSettingsKey(payload.event);
    
    // Check if this event type is enabled (if settings exist)
    // If no event settings exist, allow all events
    // If event settings exist but this event is not in the list, still allow it (permissive approach)
    if (notificationSettings?.events && 
        notificationSettings.events[eventKey] === false) {
      console.log(`Skipping Slack notification - ${eventKey} event explicitly disabled`);
      return;
    }

    console.log(`Sending Slack notification for ${payload.event} to project ${payload.projectName}`);

    // Format integration for Slack service (handle both naming conventions)
    const webhookUrl = integration.webhook_url || integration.webhookUrl;
    const accessToken = (integration.access_token || integration.accessToken || '') as string;
    const slackIntegration: SlackIntegration = {
      id: integration._id?.toString() || '',
      projectId: integration.project_id || integration.projectId || payload.projectId,
      type: 'slack',
      workspaceId: integration.workspace_id || integration.workspaceId || integration.teamId || '',
      workspaceName: integration.workspace_name || integration.workspaceName || integration.teamName || '',
      accessToken,
      botUserId: integration.bot_user_id || integration.botUserId || '',
      webhook: (webhookUrl && typeof webhookUrl === 'string') ? {
        url: webhookUrl,
        channel: integration.channel || integration.channelName || '',
        configurationUrl: integration.webhook_config_url || integration.webhookConfigUrl || ''
      } : undefined,
      channels: Array.isArray(integration.channels) ? integration.channels as string[] : [],
      recipients: Array.isArray(integration.recipients) ? integration.recipients as string[] : [],
      notificationSettings: (notificationSettings as unknown as SlackNotificationSettings) || {
        enabled: true,
        channels: Array.isArray(integration.channels) ? integration.channels as string[] : [],
        recipients: Array.isArray(integration.recipients) ? integration.recipients as string[] : [],
        events: {
          translationAdded: true,
          translationUpdated: true,
          translationApproved: true,
          translationRejected: true,
          keyAdded: true,
          keyDeleted: true,
          commentAdded: true,
          memberJoined: true,
          importCompleted: true,
          exportCompleted: true,
          versionCreated: true,
          versionReverted: true
        }
      },
      isActive: true,
      createdAt: integration.created_at || integration.createdAt || new Date(),
      updatedAt: integration.updated_at || integration.updatedAt || new Date()
    };

    // Send notification via Slack service
    await SlackService.sendNotification(
      slackIntegration,
      payload.event,
      payload.projectName,
      payload.details
    );
  }

  /**
   * Map event name to notification settings key
   */
  private static mapEventToSettingsKey(event: NotificationEvent): string {
    const mapping: Record<NotificationEvent, string> = {
      'translation_added': 'translationAdded',
      'translation_updated': 'translationUpdated',
      'translation_approved': 'translationApproved',
      'translation_rejected': 'translationRejected',
      'key_added': 'keyAdded',
      'key_deleted': 'keyDeleted',
      'comment_added': 'commentAdded',
      'member_joined': 'memberJoined',
      'import_completed': 'importCompleted',
      'export_completed': 'exportCompleted',
      'version_created': 'versionCreated',
      'version_reverted': 'versionReverted'
    };

    return mapping[event] || event;
  }

  /**
   * Helper method to send translation added notification
   */
  static async notifyTranslationAdded(
    projectId: string,
    projectName: string,
    key: string,
    language: string,
    value: string,
    userId?: string
  ): Promise<void> {
    await this.sendNotification({
      projectId,
      projectName,
      event: 'translation_added',
      details: {
        key,
        language,
        value,
        addedBy: userId
      },
      userId,
      timestamp: new Date()
    });
  }

  /**
   * Helper method to send translation approved notification
   */
  static async notifyTranslationApproved(
    projectId: string,
    projectName: string,
    key: string,
    language: string,
    approvedBy: string
  ): Promise<void> {
    await this.sendNotification({
      projectId,
      projectName,
      event: 'translation_approved',
      details: {
        key,
        language,
        approvedBy
      },
      userId: approvedBy,
      timestamp: new Date()
    });
  }

  /**
   * Helper method to send key added notification
   */
  static async notifyKeyAdded(
    projectId: string,
    projectName: string,
    key: string,
    namespace: string,
    defaultValue: string,
    userId?: string
  ): Promise<void> {
    await this.sendNotification({
      projectId,
      projectName,
      event: 'key_added',
      details: {
        key,
        namespace,
        defaultValue,
        addedBy: userId
      },
      userId,
      timestamp: new Date()
    });
  }

  /**
   * Helper method to send import completed notification
   */
  static async notifyImportCompleted(
    projectId: string,
    projectName: string,
    format: string,
    keysCount: number,
    languages: string[],
    userId?: string
  ): Promise<void> {
    await this.sendNotification({
      projectId,
      projectName,
      event: 'import_completed',
      details: {
        format,
        keysCount,
        languages,
        importedBy: userId
      },
      userId,
      timestamp: new Date()
    });
  }

  /**
   * Helper method to send export completed notification
   */
  static async notifyExportCompleted(
    projectId: string,
    projectName: string,
    format: string,
    keysCount: number,
    languages: string[],
    userId?: string
  ): Promise<void> {
    await this.sendNotification({
      projectId,
      projectName,
      event: 'export_completed',
      details: {
        format,
        keysCount,
        languages,
        exportedBy: userId
      },
      userId,
      timestamp: new Date()
    });
  }

  /**
   * Helper method to send version created notification
   */
  static async notifyVersionCreated(
    projectId: string,
    projectName: string,
    versionNumber: string,
    versionType: string,
    changelog: NotificationDetails['changelog'],
    createdBy: { user_id: string; user_name: string }
  ): Promise<void> {
    await this.sendNotification({
      projectId,
      projectName,
      event: 'version_created',
      details: {
        versionNumber,
        versionType,
        changelog,
        createdBy: createdBy.user_name
      },
      userId: createdBy.user_id,
      timestamp: new Date()
    });
  }

  /**
   * Helper method to send version reverted notification
   */
  static async notifyVersionReverted(
    projectId: string,
    projectName: string,
    newVersion: string,
    revertedToVersion: string,
    revertedBy: { user_id: string; user_name: string }
  ): Promise<void> {
    await this.sendNotification({
      projectId,
      projectName,
      event: 'version_reverted',
      details: {
        newVersion,
        revertedToVersion,
        revertedBy: revertedBy.user_name
      },
      userId: revertedBy.user_id,
      timestamp: new Date()
    });
  }

  /**
   * Send webhook notification
   */
  private static async sendWebhookNotification(
    integration: WebhookIntegrationDocument,
    payload: NotificationPayload
  ): Promise<void> {
    const webhookUrl = integration.webhook_url || integration.webhookUrl;
    
    if (!webhookUrl || typeof webhookUrl !== 'string') {
      console.log('Skipping webhook notification - no valid webhook URL');
      return;
    }

    // Check if integration is enabled
    if (integration.enabled === false) {
      console.log('Skipping webhook notification - integration disabled');
      return;
    }

    // Format payload for generic webhook
    const webhookPayload = {
      event: payload.event,
      project: {
        id: payload.projectId,
        name: payload.projectName
      },
      details: payload.details,
      timestamp: (payload.timestamp || new Date()).toISOString(),
      user: payload.userId
    };

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Koto-Event': payload.event,
      };
      
      if (integration.secret && typeof integration.secret === 'string') {
        headers['X-Webhook-Secret'] = integration.secret;
      }

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(webhookPayload)
      });

      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Failed to send webhook notification:', error);
      throw error;
    }
  }

  }