'use client';

import { useState } from 'react';
import { useToast } from '@/hooks/useToast';
import { Loader2, Slack } from 'lucide-react';
import { apiClient, handleApiResponse } from '@/lib/utils/api-client';
import Select from '@/components/ui/Select';

interface VersionConfig {
  auto_version_on_approval: boolean;
  version_strategy: 'manual' | 'auto-patch' | 'auto-minor';
  slack_notifications_enabled: boolean;
  slack_webhook_url?: string;
}

interface VersionSettingsProps {
  projectId: string;
  config: VersionConfig | null;
  onUpdate: () => void;
}

export default function VersionSettings({ projectId, config, onUpdate }: VersionSettingsProps) {
  const [settings, setSettings] = useState<VersionConfig>(config || {
    auto_version_on_approval: false,
    version_strategy: 'auto-patch',
    slack_notifications_enabled: false
  });
  const [saving, setSaving] = useState(false);
  const [testingSlack, setTestingSlack] = useState(false);
  const toast = useToast();

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await apiClient.put('/api/versions', {
        projectId,
        ...settings
      });

      await handleApiResponse(response);

      toast.success('Version settings updated successfully');
      onUpdate();
    } catch (error) {
      console.error('Error updating settings:', error);
      toast.error('Failed to update version settings');
    } finally {
      setSaving(false);
    }
  };

  const testSlackWebhook = async () => {
    if (!settings.slack_webhook_url) {
      toast.error('Please enter a Slack webhook URL first');
      return;
    }

    setTestingSlack(true);
    try {
      const response = await apiClient.post('/api/test-slack', {
        webhook_url: settings.slack_webhook_url
      });

      await handleApiResponse(response);

      toast.success('Test message sent to Slack!');
    } catch (error) {
      console.error('Error testing Slack:', error);
      toast.error('Failed to send test message to Slack');
    } finally {
      setTestingSlack(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Version Control Settings</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Configure how versions are created and tracked for this project
        </p>
      </div>

      <div className="space-y-6">
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Automatic Versioning
              </label>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Automatically create new versions when changes are approved
              </p>
            </div>
            <button
              onClick={() => setSettings({
                ...settings,
                auto_version_on_approval: !settings.auto_version_on_approval
              })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.auto_version_on_approval ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.auto_version_on_approval ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {settings.auto_version_on_approval && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Version Strategy
              </label>
              <Select
                label="Version Strategy"
                value={settings.version_strategy}
                onChange={(value) => setSettings({
                  ...settings,
                  version_strategy: value as VersionConfig['version_strategy']
                })}
                options={[
                  { value: "manual", label: "Manual - Team owner decides version number" },
                  { value: "auto-patch", label: "Auto Patch - Increment patch version (1.0.X)" },
                  { value: "auto-minor", label: "Auto Minor - Increment minor version (1.X.0)" }
                ]}
                className="w-full"
              />
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                {settings.version_strategy === 'manual' && 'Team owners will manually specify version numbers'}
                {settings.version_strategy === 'auto-patch' && 'Patch versions increment for bug fixes and small changes'}
                {settings.version_strategy === 'auto-minor' && 'Minor versions increment for new features and enhancements'}
              </p>
            </div>
          )}
        </div>

        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-4">
            <Slack className="w-5 h-5 text-gray-400" />
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Slack Notifications
              </label>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Send version updates to your Slack channel
              </p>
            </div>
            <button
              onClick={() => setSettings({
                ...settings,
                slack_notifications_enabled: !settings.slack_notifications_enabled
              })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.slack_notifications_enabled ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.slack_notifications_enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {settings.slack_notifications_enabled && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Slack Webhook URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={settings.slack_webhook_url || ''}
                  onChange={(e) => setSettings({
                    ...settings,
                    slack_webhook_url: e.target.value
                  })}
                  placeholder="https://hooks.slack.com/services/..."
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={testSlackWebhook}
                  disabled={testingSlack || !settings.slack_webhook_url}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
                >
                  {testingSlack ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Test'
                  )}
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Get this URL from your Slack app's Incoming Webhooks settings
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Settings'
          )}
        </button>
      </div>
    </div>
  );
}