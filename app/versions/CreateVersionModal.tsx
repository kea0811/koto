'use client';

import { useState } from 'react';
import { X, Package, Tag, FileText, GitBranch, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { apiClient, handleApiResponse } from '@/lib/utils/api-client';

interface CreateVersionModalProps {
  projectId: string;
  projectName: string;
  currentVersion?: string;
  onClose: () => void;
  onVersionCreated: () => void;
}

export default function CreateVersionModal({
  projectId,
  projectName,
  currentVersion = '1.0.0',
  onClose,
  onVersionCreated
}: CreateVersionModalProps) {
  const [versionType, setVersionType] = useState<'major' | 'minor' | 'patch'>('patch');
  const [customVersion, setCustomVersion] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [description, setDescription] = useState('');
  const [tag, setTag] = useState('');
  const [includeChangelog, setIncludeChangelog] = useState(true);
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  // Calculate next version based on type
  const getNextVersion = () => {
    if (useCustom && customVersion) return customVersion;
    
    const parts = currentVersion.split('.').map(Number);
    if (parts.length !== 3) return '1.0.0';
    
    let [major, minor, patch] = parts;
    
    switch (versionType) {
      case 'major':
        return `${major + 1}.0.0`;
      case 'minor':
        return `${major}.${minor + 1}.0`;
      case 'patch':
        return `${major}.${minor}.${patch + 1}`;
      default:
        return currentVersion;
    }
  };

  const handleCreateVersion = async () => {
    const newVersion = getNextVersion();
    
    if (!newVersion || newVersion === currentVersion) {
      toast.error('Please specify a new version number');
      return;
    }

    setCreating(true);
    
    try {
      const response = await apiClient.post('/api/versions/create', {
        project_id: projectId,
        version: newVersion,
        version_type: useCustom ? 'manual' : versionType,
        description,
        tag: tag || undefined,
        include_changelog: includeChangelog
      });

      const data = await handleApiResponse(response);

      if (data.success) {
        toast.success(`Version ${newVersion} created successfully!`);
        onVersionCreated();
        onClose();
      } else {
        toast.error(data.error || 'Failed to create version');
      }
    } catch (error) {
      console.error('Error creating version:', error);
      toast.error('Failed to create version');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
              <Package className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Create New Version
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {projectName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Current Version Info */}
        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Current Version</p>
              <p className="text-lg font-mono font-semibold text-gray-900 dark:text-white">
                v{currentVersion}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Release Branch
              </span>
            </div>
          </div>
        </div>

        {/* Version Type Selection */}
        <div className="mb-6 space-y-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Version Type
          </label>
          
          <div className="grid grid-cols-3 gap-3">
            {(['major', 'minor', 'patch'] as const).map((type) => (
              <button
                key={type}
                onClick={() => {
                  setVersionType(type);
                  setUseCustom(false);
                }}
                disabled={useCustom}
                className={`p-3 rounded-lg border-2 transition-all ${
                  !useCustom && versionType === type
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                } ${useCustom ? 'opacity-50' : ''}`}
              >
                <div className="font-medium text-gray-900 dark:text-white capitalize">
                  {type}
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  {type === 'major' && 'Breaking changes'}
                  {type === 'minor' && 'New features'}
                  {type === 'patch' && 'Bug fixes'}
                </div>
                <div className="text-sm font-mono text-indigo-600 dark:text-indigo-400 mt-2">
                  → v{(() => {
                    const parts = currentVersion.split('.').map(Number);
                    if (parts.length !== 3) return '1.0.0';
                    let [major, minor, patch] = parts;
                    if (type === 'major') return `${major + 1}.0.0`;
                    if (type === 'minor') return `${major}.${minor + 1}.0`;
                    return `${major}.${minor}.${patch + 1}`;
                  })()}
                </div>
              </button>
            ))}
          </div>

          {/* Custom Version Option */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="useCustom"
              checked={useCustom}
              onChange={(e) => setUseCustom(e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
            />
            <label htmlFor="useCustom" className="text-sm text-gray-700 dark:text-gray-300">
              Use custom version number
            </label>
          </div>

          {useCustom && (
            <input
              type="text"
              value={customVersion}
              onChange={(e) => setCustomVersion(e.target.value)}
              placeholder="e.g., 2.0.0-beta.1"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          )}
        </div>

        {/* Description */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Release Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the changes in this release..."
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Tag */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Release Tag (Optional)
          </label>
          <div className="relative">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="e.g., stable, production, beta"
              className="w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Options */}
        <div className="mb-6 space-y-3">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={includeChangelog}
              onChange={(e) => setIncludeChangelog(e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
            />
            <div>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Include changelog from recent changes
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Automatically document all translation changes since last version
              </p>
            </div>
          </label>
        </div>

        {/* Summary */}
        <div className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-indigo-900 dark:text-indigo-300 mb-1">
                Ready to create version
              </p>
              <p className="text-sm text-indigo-700 dark:text-indigo-400">
                <span className="font-mono font-semibold">v{getNextVersion()}</span>
                {description && <span> - {description}</span>}
              </p>
              {includeChangelog && (
                <p className="text-xs text-indigo-600 dark:text-indigo-500 mt-1">
                  Will include all changes since v{currentVersion}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            disabled={creating}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateVersion}
            disabled={creating}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
          >
            {creating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Package className="w-4 h-4" />
                Create Version
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}