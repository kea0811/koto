'use client';

import { X, AlertTriangle, RotateCcw, Loader2 } from 'lucide-react';

interface ConfirmRevertModalProps {
  targetVersion: string;
  currentVersion: string;
  onConfirm: () => void;
  onCancel: () => void;
  isProcessing: boolean;
}

export default function ConfirmRevertModal({
  targetVersion,
  currentVersion,
  onConfirm,
  onCancel,
  isProcessing
}: ConfirmRevertModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Confirm Version Revert
            </h2>
          </div>
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="mb-6">
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Are you sure you want to revert to version <strong className="text-gray-900 dark:text-white">v{targetVersion}</strong>?
          </p>
          
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
            <p className="text-sm text-amber-800 dark:text-amber-300">
              <strong>Important:</strong> This action will create a new version with the contents of v{targetVersion}. 
              The current version (v{currentVersion}) will remain in history.
            </p>
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-1.5"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                All translation keys and values from v{targetVersion} will be restored
              </p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-1.5"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                A new version number will be automatically assigned
              </p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-1.5"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                This action cannot be undone (but you can revert again if needed)
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isProcessing}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 flex items-center gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Reverting...
              </>
            ) : (
              <>
                <RotateCcw className="w-4 h-4" />
                Revert to v{targetVersion}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}