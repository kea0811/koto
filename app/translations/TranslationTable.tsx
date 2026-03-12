'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Hash,
  ChevronDown,
  ChevronRight,
  Edit,
  Sparkles,
  Loader2,
  Trash2,
  Clock,
} from 'lucide-react';
import { tableRowVariants } from '@/lib/motion';

interface Language {
  code: string;
  name: string;
  flag: string;
}

interface Project {
  id: string;
  name: string;
  slug: string;
}

interface TranslationKey {
  id: string;
  key: string;
  namespace: string;
  description?: string;
  project?: Project;
  projects?: Project[];
  translations: Record<string, string>;
  completion: number;
}

interface TranslationTableProps {
  keys: TranslationKey[];
  enabledLanguages: Language[];
  selectedProject?: string;
  collapsedNamespaces: Set<string>;
  toggleNamespace: (namespace: string) => void;
  editingCell: string | null;
  editValue: string;
  setEditValue: (value: string) => void;
  handleEditClick: (keyId: string, languageCode: string, currentValue: string) => void;
  handleSaveEdit: (keyId: string, languageCode: string) => void;
  handleCancelEdit: () => void;
  updatingTranslation: boolean;
  getCompletionColor: (completion: number) => string;
  getCompletionBg: (completion: number) => string;
  handleGetAISuggestions: (keyId: string, key: string, targetLanguage: string, sourceText?: string) => Promise<void>;
  gettingAISuggestion: boolean;
  aiSuggestions: string[];
  showSuggestions: boolean;
  handleSelectSuggestion: (suggestion: string) => void;
  setShowSuggestions: (show: boolean) => void;
  handleDeleteKey: (keyId: string, keyName: string) => void;
  hasAIAccess: boolean;
}

export default function TranslationTable({
  keys,
  enabledLanguages,
  selectedProject,
  collapsedNamespaces,
  toggleNamespace,
  editingCell,
  editValue,
  setEditValue,
  handleEditClick,
  handleSaveEdit,
  handleCancelEdit,
  updatingTranslation,
  getCompletionColor,
  getCompletionBg,
  handleGetAISuggestions,
  gettingAISuggestion,
  aiSuggestions,
  showSuggestions,
  handleSelectSuggestion,
  setShowSuggestions,
  handleDeleteKey,
  hasAIAccess,
}: TranslationTableProps) {
  // Group keys by namespace
  const groupedKeys = keys.reduce((acc, key) => {
    if (!acc[key.namespace]) {
      acc[key.namespace] = [];
    }
    acc[key.namespace].push(key);
    return acc;
  }, {} as Record<string, TranslationKey[]>);

  return (
    <div className="h-full overflow-auto border border-gray-200 dark:border-gray-700 rounded-lg">
      <table className="w-full">
        {/* Sticky Header */}
        <thead className="sticky top-0 z-30 bg-gray-50 dark:bg-gray-900 shadow-lg">
          <tr>
            {/* Key Column Header - Sticky Left */}
            <th className="sticky left-0 z-40 min-w-[320px] max-w-[320px] px-6 py-4 text-left bg-gray-50 dark:bg-gray-900 border-b-2 border-r border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Translation Key
                </span>
              </div>
            </th>
            
            {/* Language Headers */}
            {enabledLanguages.map(language => (
              <th 
                key={language.code} 
                className="relative min-w-[256px] px-4 py-4 text-left bg-gray-50 dark:bg-gray-900 border-b-2 border-r border-gray-200 dark:border-gray-700 last:border-r-0"
              >
                {/* Language color bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">{language.flag}</span>
                  <div>
                    <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      {language.name}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {language.code}
                    </div>
                  </div>
                </div>
              </th>
            ))}
          </tr>
        </thead>

        {/* Table Body */}
        <tbody>
          <AnimatePresence>
            {Object.entries(groupedKeys).map(([namespace, namespaceKeys]) => (
              <React.Fragment key={namespace}>
                {/* Namespace Header Row */}
                <tr className="group">
                  <td 
                    colSpan={enabledLanguages.length + 1} 
                    className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 border-b border-gray-200 dark:border-gray-700"
                  >
                    <button
                      onClick={() => toggleNamespace(namespace)}
                      className="w-full px-6 py-3 flex items-center justify-between text-left hover:bg-indigo-100/50 dark:hover:bg-gray-600/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <ChevronRight 
                          className={`w-4 h-4 text-indigo-600 dark:text-indigo-400 transition-transform ${
                            !collapsedNamespaces.has(namespace) ? 'rotate-90' : ''
                          }`} 
                        />
                        <span className="text-sm font-semibold text-indigo-900 dark:text-indigo-300">
                          {namespace}
                        </span>
                        <span className="text-xs text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 px-2 py-1 rounded-full">
                          {namespaceKeys.length} keys
                        </span>
                      </div>
                      <div className="text-xs text-indigo-600 dark:text-indigo-400">
                        {Math.round(namespaceKeys.reduce((sum, key) => sum + key.completion, 0) / namespaceKeys.length)}% avg
                      </div>
                    </button>
                  </td>
                </tr>

                {/* Namespace Keys */}
                {!collapsedNamespaces.has(namespace) && namespaceKeys.map((translationKey) => (
                  <motion.tr
                    key={translationKey.id}
                    variants={tableRowVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="group hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors"
                  >
                    {/* Key Column - Sticky Left */}
                    <td className="sticky left-0 z-20 min-w-[320px] max-w-[320px] px-6 py-4 bg-white dark:bg-gray-950 border-b border-r border-gray-200 dark:border-gray-700">
                      <div className="space-y-2">
                        {/* Key and Delete Button */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <code className="inline-block text-sm font-mono text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded max-w-full truncate" title={translationKey.key}>
                              {translationKey.key}
                            </code>
                            {selectedProject === 'all' && translationKey.project && (
                              <div className="mt-1">
                                <span className="inline-flex items-center text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 px-2 py-0.5 rounded">
                                  {translationKey.project.name}
                                </span>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => handleDeleteKey(translationKey.id, translationKey.key)}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-all"
                            title="Delete translation key"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        
                        {/* Description */}
                        {translationKey.description && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2" title={translationKey.description}>
                            {translationKey.description}
                          </p>
                        )}
                        
                        {/* Progress */}
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full bg-gradient-to-r ${getCompletionBg(translationKey.completion)} transition-all duration-300`}
                              style={{ width: `${translationKey.completion}%` }}
                            />
                          </div>
                          <span className={`text-xs font-medium ${getCompletionColor(translationKey.completion)}`}>
                            {translationKey.completion}%
                          </span>
                        </div>
                      </div>
                    </td>
                    
                    {/* Language Columns */}
                    {enabledLanguages.map(language => {
                      const cellId = `${translationKey.id}-${language.code}`;
                      const translation = translationKey.translations[language.code] || '';
                      const isEditing = editingCell === cellId;
                      const isMissing = !translation || translation.trim() === '';
                      
                      return (
                        <td 
                          key={language.code} 
                          className="min-w-[256px] px-4 py-4 border-b border-r border-gray-200 dark:border-gray-700 last:border-r-0"
                        >
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="flex flex-col gap-2">
                                <textarea
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-full px-3 py-2 pr-3 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                                  autoFocus
                                  rows={4}
                                />
                                {showSuggestions && aiSuggestions.length > 0 && (
                                  <div className="space-y-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">AI Suggestions:</span>
                                      <button
                                        onClick={() => setShowSuggestions(false)}
                                        className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                    {aiSuggestions.map((suggestion, index) => (
                                      <button
                                        key={index}
                                        onClick={() => handleSelectSuggestion(suggestion)}
                                        className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 rounded-md border border-gray-200 dark:border-gray-600 hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all"
                                      >
                                        <div className="flex items-start gap-2">
                                          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{index + 1}.</span>
                                          <span className="flex-1">{suggestion}</span>
                                        </div>
                                      </button>
                                    ))}
                                  </div>
                                )}
                                {hasAIAccess && (
                                  <button
                                    onClick={() => {
                                      handleGetAISuggestions(
                                        translationKey.id,
                                        translationKey.key,
                                        language.name,
                                        translationKey.translations['en'] || translationKey.key
                                      );
                                    }}
                                    disabled={gettingAISuggestion}
                                    className="w-full px-3 py-2 text-xs bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-md hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
                                    title="Get AI suggestions"
                                  >
                                    {gettingAISuggestion ? (
                                      <>
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                        <span>Getting suggestions...</span>
                                      </>
                                    ) : (
                                      <>
                                        <Sparkles className="w-3 h-3" />
                                        <span>Get AI Suggestions</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                              <div className="flex justify-end pt-2 border-t border-gray-200 dark:border-gray-700">
                                <div className="flex gap-2">
                                  <button
                                    onClick={handleCancelEdit}
                                    className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleSaveEdit(translationKey.id, language.code)}
                                    disabled={updatingTranslation}
                                    className="px-3 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                                  >
                                    {updatingTranslation ? 'Saving...' : 'Save'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div 
                              className={`relative group min-h-[60px] flex items-center justify-center rounded-md border-2 border-dashed transition-all cursor-pointer ${
                                isMissing 
                                  ? 'border-gray-200 dark:border-gray-600 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20' 
                                  : 'border-transparent bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                              onClick={() => handleEditClick(translationKey.id, language.code, translation)}
                            >
                              {isMissing ? (
                                <div className="flex flex-col items-center justify-center gap-1 text-gray-400 dark:text-gray-500">
                                  <Edit className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                  <span className="text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                                    Click to add
                                  </span>
                                </div>
                              ) : (
                                <div className="w-full p-2">
                                  <p className="text-sm text-gray-900 dark:text-white break-words line-clamp-3" title={translation}>
                                    {translation}
                                  </p>
                                  <Edit className="absolute top-2 right-2 w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </motion.tr>
                ))}
              </React.Fragment>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  );
}