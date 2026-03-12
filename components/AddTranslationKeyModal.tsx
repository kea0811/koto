'use client';

import React, { useState } from 'react';
import { X, Plus, Hash, FileText, Folder } from 'lucide-react';
import Select from '@/components/ui/Select';

interface Project {
  id: string;
  name: string;
}

interface AddTranslationKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  onAdd: (key: string, namespace: string, description: string, projectId: string) => Promise<void>;
  existingNamespaces: string[];
}

export default function AddTranslationKeyModal({
  isOpen,
  onClose,
  projects,
  onAdd,
  existingNamespaces
}: AddTranslationKeyModalProps) {
  const [key, setKey] = useState('');
  const [selectedNamespace, setSelectedNamespace] = useState(existingNamespaces[0] || '');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!key.trim()) {
      setError('Translation key is required');
      return;
    }

    if (!key.match(/^[a-zA-Z0-9._-]+$/)) {
      setError('Key can only contain letters, numbers, dots, dashes, and underscores');
      return;
    }

    if (!selectedNamespace) {
      setError('Please select a namespace');
      return;
    }

    if (!projectId) {
      setError('Please select a project');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAdd(key.trim(), selectedNamespace, description.trim(), projectId);
      // Reset form
      setKey('');
      setDescription('');
      setProjectId(projects[0]?.id || '');
      setSelectedNamespace(existingNamespaces[0] || '');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add translation key');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Add Translation Key
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Project Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Project
            </label>
            <div className="relative">
              <Folder className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 z-10 pointer-events-none" />
              <Select
                value={projectId}
                onChange={(value) => setProjectId(value)}
                options={[
                  { value: "", label: "Select a project" },
                  ...projects.map(project => ({
                    value: project.id,
                    label: project.name
                  }))
                ]}
                className="pl-10"
                required
              />
            </div>
          </div>

          {/* Translation Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Translation Key
            </label>
            <div className="relative">
              <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="e.g., button.submit, header.title"
                className="w-full pl-10 pr-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Use dots to create nested keys (e.g., auth.login.button)
            </p>
          </div>

          {/* Namespace */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Namespace
            </label>
            
            {existingNamespaces.length > 0 ? (
              <Select
                value={selectedNamespace}
                onChange={(value) => setSelectedNamespace(value)}
                options={existingNamespaces.map(ns => ({
                  value: ns,
                  label: ns
                }))}
                className="w-full"
                required
              />
            ) : (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-sm text-yellow-600 dark:text-yellow-400">
                  No namespaces available. Please create a namespace first in the project settings.
                </p>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description (Optional)
            </label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what this translation key is used for..."
                rows={3}
                className="w-full pl-10 pr-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:shadow-lg hover:shadow-green-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Add Key
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}