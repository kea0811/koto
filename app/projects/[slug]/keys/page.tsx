'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  Plus,
  MoreHorizontal,
  Edit2,
  Trash2,
  Clock,
  CheckCircle,
  AlertCircle,
  X,
  Save,
  Tag,
  MessageSquare,
  Eye,
  FileText,
} from 'lucide-react';
import Link from 'next/link';
import { pageVariants, tableRowVariants, panelVariants, fadeInVariants } from '@/lib/motion';

// Mock data - replace with API calls
const mockKeys = [
  {
    id: '1',
    keyPath: 'auth.login.title',
    namespace: 'auth',
    description: 'Title for the login page',
    tags: ['ui', 'auth'],
    status: 'approved',
    translations: [
      { language: 'en', text: 'Sign In', status: 'approved' },
      { language: 'es', text: 'Iniciar Sesión', status: 'approved' },
      { language: 'fr', text: 'Se connecter', status: 'review' },
      { language: 'de', text: '', status: 'draft' },
    ],
    lastModified: '2024-01-15T10:30:00Z',
    modifiedBy: 'john.doe@example.com',
  },
  {
    id: '2',
    keyPath: 'auth.login.button',
    namespace: 'auth',
    description: 'Login button text',
    tags: ['ui', 'button'],
    status: 'review',
    translations: [
      { language: 'en', text: 'Log In', status: 'approved' },
      { language: 'es', text: 'Acceder', status: 'review' },
      { language: 'fr', text: 'Connexion', status: 'draft' },
      { language: 'de', text: 'Anmelden', status: 'approved' },
    ],
    lastModified: '2024-01-15T09:15:00Z',
    modifiedBy: 'jane.smith@example.com',
  },
  {
    id: '3',
    keyPath: 'navigation.home',
    namespace: 'navigation',
    description: 'Home navigation link',
    tags: ['navigation'],
    status: 'approved',
    translations: [
      { language: 'en', text: 'Home', status: 'approved' },
      { language: 'es', text: 'Inicio', status: 'approved' },
      { language: 'fr', text: 'Accueil', status: 'approved' },
      { language: 'de', text: 'Startseite', status: 'approved' },
    ],
    lastModified: '2024-01-14T16:45:00Z',
    modifiedBy: 'alex.johnson@example.com',
  },
];

const mockLanguages = ['en', 'es', 'fr', 'de'];

const statusColors = {
  draft: 'text-gray-500',
  review: 'text-yellow-600',
  approved: 'text-green-600',
  rejected: 'text-red-600',
};

const statusIcons = {
  draft: Clock,
  review: AlertCircle,
  approved: CheckCircle,
  rejected: X,
};

export default function KeysPage({ params }: { params: { slug: string } }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [namespaceFilter, setNamespaceFilter] = useState('all');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [editingCell, setEditingCell] = useState<{ keyId: string; language: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // Filter keys based on search and filters
  const filteredKeys = useMemo(() => {
    return mockKeys.filter((key) => {
      const matchesSearch = key.keyPath.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           key.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || key.status === statusFilter;
      const matchesNamespace = namespaceFilter === 'all' || key.namespace === namespaceFilter;
      
      return matchesSearch && matchesStatus && matchesNamespace;
    });
  }, [searchQuery, statusFilter, namespaceFilter]);

  const handleEditStart = (keyId: string, language: string, currentText: string) => {
    setEditingCell({ keyId, language });
    setEditValue(currentText);
  };

  const handleEditSave = () => {
    // TODO: Implement API call to save translation
    console.log('Saving translation:', editingCell, editValue);
    setEditingCell(null);
    setEditValue('');
  };

  const handleEditCancel = () => {
    setEditingCell(null);
    setEditValue('');
  };

  const selectedKeyData = selectedKey ? mockKeys.find(k => k.id === selectedKey) : null;

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen bg-background"
    >
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Translation Keys</h1>
            <p className="mt-2 text-muted-foreground">
              Manage translations for {params.slug}
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href={`/projects/${params.slug}/keys/new`}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Key
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search keys..."
              className="w-full pl-10 pr-4 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <select
            className="px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="review">Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            className="px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
            value={namespaceFilter}
            onChange={(e) => setNamespaceFilter(e.target.value)}
          >
            <option value="all">All Namespaces</option>
            <option value="auth">Auth</option>
            <option value="navigation">Navigation</option>
            <option value="common">Common</option>
          </select>
        </div>

        <div className="flex gap-6">
          {/* Main Table */}
          <div className="flex-1">
            <div className="bg-card border border-border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-4 font-medium text-muted-foreground">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedKeys(filteredKeys.map(k => k.id));
                            } else {
                              setSelectedKeys([]);
                            }
                          }}
                        />
                      </th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Key</th>
                      {mockLanguages.map((lang) => (
                        <th key={lang} className="text-left p-4 font-medium text-muted-foreground uppercase">
                          {lang}
                        </th>
                      ))}
                      <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence>
                      {filteredKeys.map((key) => (
                        <motion.tr
                          key={key.id}
                          variants={tableRowVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          whileHover="hover"
                          className="border-t border-border"
                        >
                          <td className="p-4">
                            <input
                              type="checkbox"
                              className="rounded border-border"
                              checked={selectedKeys.includes(key.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedKeys([...selectedKeys, key.id]);
                                } else {
                                  setSelectedKeys(selectedKeys.filter(id => id !== key.id));
                                }
                              }}
                            />
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col">
                              <button
                                className="text-sm font-medium text-left hover:text-primary"
                                onClick={() => setSelectedKey(key.id)}
                              >
                                {key.keyPath}
                              </button>
                              <span className="text-xs text-muted-foreground">{key.namespace}</span>
                            </div>
                          </td>
                          {mockLanguages.map((lang) => {
                            const translation = key.translations.find(t => t.language === lang);
                            const isEditing = editingCell?.keyId === key.id && editingCell?.language === lang;
                            
                            return (
                              <td key={lang} className="p-4">
                                {isEditing ? (
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={editValue}
                                      onChange={(e) => setEditValue(e.target.value)}
                                      className="flex-1 px-2 py-1 text-sm border border-input rounded focus:outline-none focus:ring-1 focus:ring-ring"
                                      autoFocus
                                    />
                                    <button
                                      onClick={handleEditSave}
                                      className="p-1 text-green-600 hover:text-green-700"
                                    >
                                      <Save className="h-3 w-3" />
                                    </button>
                                    <button
                                      onClick={handleEditCancel}
                                      className="p-1 text-red-600 hover:text-red-700"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 group">
                                    <span className="text-sm flex-1">
                                      {translation?.text || '—'}
                                    </span>
                                    {translation?.status && (
                                      <span className={`text-xs ${statusColors[translation.status]}`}>
                                        ●
                                      </span>
                                    )}
                                    <button
                                      onClick={() => handleEditStart(key.id, lang, translation?.text || '')}
                                      className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-foreground"
                                    >
                                      <Edit2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            );
                          })}
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              {(() => {
                                const StatusIcon = statusIcons[key.status];
                                return <StatusIcon className={`h-4 w-4 ${statusColors[key.status]}`} />;
                              })()}
                              <span className={`text-sm capitalize ${statusColors[key.status]}`}>
                                {key.status}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">
                            <button className="p-2 text-muted-foreground hover:text-foreground">
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Side Panel */}
          <AnimatePresence>
            {selectedKeyData && (
              <motion.div
                variants={panelVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="w-80 bg-card border border-border rounded-lg p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Key Details</h3>
                  <button
                    onClick={() => setSelectedKey(null)}
                    className="p-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Key Path */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Key Path</label>
                    <p className="text-sm font-mono bg-muted/50 p-2 rounded mt-1">
                      {selectedKeyData.keyPath}
                    </p>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Description</label>
                    <p className="text-sm mt-1">{selectedKeyData.description || 'No description'}</p>
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Tags</label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedKeyData.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary/10 text-primary"
                        >
                          <Tag className="h-3 w-3 mr-1" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Last Modified */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Last Modified</label>
                    <p className="text-sm mt-1">
                      {new Date(selectedKeyData.lastModified).toLocaleDateString()} by {selectedKeyData.modifiedBy}
                    </p>
                  </div>

                  {/* Translation Status Summary */}
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Translation Status</label>
                    <div className="space-y-2 mt-2">
                      {selectedKeyData.translations.map((translation) => (
                        <div key={translation.language} className="flex items-center justify-between">
                          <span className="text-sm uppercase font-mono">{translation.language}</span>
                          <div className="flex items-center gap-2">
                            {(() => {
                              const StatusIcon = statusIcons[translation.status];
                              return <StatusIcon className={`h-3 w-3 ${statusColors[translation.status]}`} />;
                            })()}
                            <span className={`text-xs capitalize ${statusColors[translation.status]}`}>
                              {translation.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="border-t border-border pt-4 space-y-2">
                    <button className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm border border-border rounded-md hover:bg-accent">
                      <MessageSquare className="h-4 w-4" />
                      Add Comment
                    </button>
                    <button className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm border border-border rounded-md hover:bg-accent">
                      <FileText className="h-4 w-4" />
                      View History
                    </button>
                    <button className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-destructive border border-destructive rounded-md hover:bg-destructive/10">
                      <Trash2 className="h-4 w-4" />
                      Delete Key
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}