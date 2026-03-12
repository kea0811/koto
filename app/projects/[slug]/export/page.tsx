'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download,
  FileText,
  Settings,
  CheckCircle,
  ArrowLeft,
  FileJson,
  FileSpreadsheet,
  FileCode,
  Globe,
  Filter,
  Calendar,
  Eye,
  RefreshCw,
  Package,
} from 'lucide-react';
import Link from 'next/link';
import { pageVariants, cardVariants, fadeInVariants, listItemVariants } from '@/lib/motion';

// Mock data
const mockLanguages = [
  { code: 'en', name: 'English', flag: '🇺🇸', completeness: 100 },
  { code: 'es', name: 'Spanish', flag: '🇪🇸', completeness: 85 },
  { code: 'fr', name: 'French', flag: '🇫🇷', completeness: 92 },
  { code: 'de', name: 'German', flag: '🇩🇪', completeness: 78 },
];

const mockNamespaces = [
  { name: 'auth', keyCount: 24, completeness: 95 },
  { name: 'navigation', keyCount: 12, completeness: 100 },
  { name: 'common', keyCount: 45, completeness: 88 },
  { name: 'forms', keyCount: 18, completeness: 92 },
  { name: 'errors', keyCount: 15, completeness: 100 },
];

const exportFormats = [
  {
    id: 'json',
    name: 'JSON',
    description: 'Nested JSON format suitable for web applications',
    icon: FileJson,
    extension: '.json',
    supportsNesting: true,
    supportsMetadata: false,
  },
  {
    id: 'json-flat',
    name: 'JSON (Flat)',
    description: 'Flat JSON format with dot-notation keys',
    icon: FileJson,
    extension: '.json',
    supportsNesting: false,
    supportsMetadata: false,
  },
  {
    id: 'csv',
    name: 'CSV',
    description: 'Comma-separated values for spreadsheet applications',
    icon: FileSpreadsheet,
    extension: '.csv',
    supportsNesting: false,
    supportsMetadata: true,
  },
  {
    id: 'xlsx',
    name: 'Excel',
    description: 'Excel spreadsheet format with multiple sheets',
    icon: FileSpreadsheet,
    extension: '.xlsx',
    supportsNesting: false,
    supportsMetadata: true,
  },
  {
    id: 'po',
    name: 'Gettext PO',
    description: 'GNU gettext Portable Object format',
    icon: FileCode,
    extension: '.po',
    supportsNesting: false,
    supportsMetadata: true,
  },
  {
    id: 'properties',
    name: 'Properties',
    description: 'Java properties file format',
    icon: FileText,
    extension: '.properties',
    supportsNesting: false,
    supportsMetadata: false,
  },
];

export default function ExportPage({ params }: { params: { slug: string } }) {
  const [step, setStep] = useState<'configure' | 'preview' | 'exporting' | 'complete'>('configure');
  const [exportConfig, setExportConfig] = useState({
    format: 'json',
    languages: ['en', 'es'],
    namespaces: [] as string[],
    includeMetadata: false,
    includeEmptyTranslations: false,
    filterByStatus: 'all',
    groupByNamespace: false,
    minifyOutput: false,
  });
  const [exportProgress, setExportProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState('');

  const selectedFormat = exportFormats.find(f => f.id === exportConfig.format);

  const handleExport = async () => {
    setStep('exporting');
    
    // Simulate export progress
    for (let i = 0; i <= 100; i += 20) {
      setExportProgress(i);
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // Simulate download URL generation
    setDownloadUrl(`/api/projects/${params.slug}/export/download?format=${exportConfig.format}&languages=${exportConfig.languages.join(',')}`);
    setStep('complete');
  };

  const updateLanguages = (languageCode: string, checked: boolean) => {
    if (checked) {
      setExportConfig({
        ...exportConfig,
        languages: [...exportConfig.languages, languageCode],
      });
    } else {
      setExportConfig({
        ...exportConfig,
        languages: exportConfig.languages.filter(l => l !== languageCode),
      });
    }
  };

  const updateNamespaces = (namespace: string, checked: boolean) => {
    if (checked) {
      setExportConfig({
        ...exportConfig,
        namespaces: [...exportConfig.namespaces, namespace],
      });
    } else {
      setExportConfig({
        ...exportConfig,
        namespaces: exportConfig.namespaces.filter(n => n !== namespace),
      });
    }
  };

  const getEstimatedSize = () => {
    const baseSize = exportConfig.languages.length * 
                    (exportConfig.namespaces.length || mockNamespaces.length) * 
                    50; // Rough estimate
    return Math.max(1, Math.round(baseSize / 1024)); // KB
  };

  const getEstimatedKeyCount = () => {
    const selectedNamespaces = exportConfig.namespaces.length > 0 
      ? mockNamespaces.filter(n => exportConfig.namespaces.includes(n.name))
      : mockNamespaces;
    
    return selectedNamespaces.reduce((total, ns) => total + ns.keyCount, 0);
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen bg-background"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link
            href={`/projects/${params.slug}/keys`}
            className="p-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Export Translations</h1>
            <p className="mt-2 text-muted-foreground">
              Export translations from {params.slug} in various formats
            </p>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-8">
              {[
                { id: 'configure', label: 'Configure', icon: Settings },
                { id: 'preview', label: 'Preview', icon: Eye },
                { id: 'exporting', label: 'Export', icon: RefreshCw },
                { id: 'complete', label: 'Download', icon: Download },
              ].map((stepItem, index) => {
                const Icon = stepItem.icon;
                const isActive = step === stepItem.id;
                const isCompleted = ['configure', 'preview'].includes(stepItem.id) && 
                  ['exporting', 'complete'].includes(step);
                
                return (
                  <div key={stepItem.id} className="flex items-center">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                      isActive 
                        ? 'bg-primary text-primary-foreground' 
                        : isCompleted
                        ? 'bg-green-600 text-white'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className={`ml-2 text-sm ${
                      isActive ? 'text-foreground font-medium' : 'text-muted-foreground'
                    }`}>
                      {stepItem.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ 
                width: step === 'configure' ? '25%' : 
                       step === 'preview' ? '50%' : 
                       step === 'exporting' ? '75%' : '100%' 
              }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 'configure' && (
            <motion.div
              key="configure"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-6"
            >
              {/* Export Format */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Export Format</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {exportFormats.map((format) => {
                    const Icon = format.icon;
                    const isSelected = exportConfig.format === format.id;
                    
                    return (
                      <div
                        key={format.id}
                        className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                          isSelected 
                            ? 'border-primary bg-primary/5' 
                            : 'border-border hover:bg-muted/50'
                        }`}
                        onClick={() => setExportConfig({ ...exportConfig, format: format.id })}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <Icon className={`h-5 w-5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                          <h3 className="font-medium">{format.name}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{format.description}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="bg-muted px-2 py-1 rounded">{format.extension}</span>
                          {format.supportsMetadata && (
                            <span className="bg-green-100 text-green-700 px-2 py-1 rounded">Metadata</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Languages */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Languages</h2>
                
                <div className="space-y-3">
                  {mockLanguages.map((language) => (
                    <div key={language.code} className="flex items-center justify-between p-3 border border-border rounded-lg">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={exportConfig.languages.includes(language.code)}
                          onChange={(e) => updateLanguages(language.code, e.target.checked)}
                          className="rounded border-border"
                        />
                        <span className="text-lg">{language.flag}</span>
                        <div>
                          <p className="font-medium">{language.name}</p>
                          <p className="text-sm text-muted-foreground">{language.code}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{language.completeness}%</p>
                        <div className="w-20 bg-muted rounded-full h-2 mt-1">
                          <div 
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${language.completeness}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Namespaces */}
              <div className="bg-card border border-border rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Namespaces</h2>
                  <button
                    onClick={() => {
                      if (exportConfig.namespaces.length === mockNamespaces.length) {
                        setExportConfig({ ...exportConfig, namespaces: [] });
                      } else {
                        setExportConfig({ ...exportConfig, namespaces: mockNamespaces.map(n => n.name) });
                      }
                    }}
                    className="text-sm text-primary hover:underline"
                  >
                    {exportConfig.namespaces.length === mockNamespaces.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                
                <div className="space-y-3">
                  {mockNamespaces.map((namespace) => (
                    <div key={namespace.name} className="flex items-center justify-between p-3 border border-border rounded-lg">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={exportConfig.namespaces.includes(namespace.name)}
                          onChange={(e) => updateNamespaces(namespace.name, e.target.checked)}
                          className="rounded border-border"
                        />
                        <div>
                          <p className="font-medium">{namespace.name}</p>
                          <p className="text-sm text-muted-foreground">{namespace.keyCount} keys</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{namespace.completeness}%</p>
                        <div className="w-20 bg-muted rounded-full h-2 mt-1">
                          <div 
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${namespace.completeness}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                {exportConfig.namespaces.length === 0 && (
                  <p className="text-sm text-muted-foreground mt-3">
                    No namespaces selected. All namespaces will be included.
                  </p>
                )}
              </div>

              {/* Options */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Export Options</h2>
                
                <div className="space-y-4">
                  <div>
                    <label htmlFor="filterByStatus" className="block text-sm font-medium mb-2">
                      Translation Status Filter
                    </label>
                    <select
                      id="filterByStatus"
                      className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      value={exportConfig.filterByStatus}
                      onChange={(e) => setExportConfig({ ...exportConfig, filterByStatus: e.target.value })}
                    >
                      <option value="all">All Translations</option>
                      <option value="approved">Approved Only</option>
                      <option value="review">Review Only</option>
                      <option value="draft">Draft Only</option>
                    </select>
                  </div>

                  {selectedFormat?.supportsMetadata && (
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="includeMetadata"
                        checked={exportConfig.includeMetadata}
                        onChange={(e) => setExportConfig({ ...exportConfig, includeMetadata: e.target.checked })}
                        className="rounded border-border"
                      />
                      <label htmlFor="includeMetadata" className="text-sm">
                        Include metadata (descriptions, tags, creation dates)
                      </label>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="includeEmptyTranslations"
                      checked={exportConfig.includeEmptyTranslations}
                      onChange={(e) => setExportConfig({ ...exportConfig, includeEmptyTranslations: e.target.checked })}
                      className="rounded border-border"
                    />
                    <label htmlFor="includeEmptyTranslations" className="text-sm">
                      Include keys with empty translations
                    </label>
                  </div>

                  {exportConfig.format.startsWith('json') && (
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="minifyOutput"
                        checked={exportConfig.minifyOutput}
                        onChange={(e) => setExportConfig({ ...exportConfig, minifyOutput: e.target.checked })}
                        className="rounded border-border"
                      />
                      <label htmlFor="minifyOutput" className="text-sm">
                        Minify JSON output
                      </label>
                    </div>
                  )}

                  {['csv', 'xlsx'].includes(exportConfig.format) && (
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="groupByNamespace"
                        checked={exportConfig.groupByNamespace}
                        onChange={(e) => setExportConfig({ ...exportConfig, groupByNamespace: e.target.checked })}
                        className="rounded border-border"
                      />
                      <label htmlFor="groupByNamespace" className="text-sm">
                        Group by namespace (separate sheets/files)
                      </label>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setStep('preview')}
                  disabled={exportConfig.languages.length === 0}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                >
                  Preview Export
                </button>
              </div>
            </motion.div>
          )}

          {step === 'preview' && (
            <motion.div
              key="preview"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-6"
            >
              {/* Export Summary */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Export Summary</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <p className="text-2xl font-bold text-primary">{getEstimatedKeyCount()}</p>
                    <p className="text-sm text-muted-foreground">Total Keys</p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{exportConfig.languages.length}</p>
                    <p className="text-sm text-muted-foreground">Languages</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {exportConfig.namespaces.length || mockNamespaces.length}
                    </p>
                    <p className="text-sm text-muted-foreground">Namespaces</p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">~{getEstimatedSize()}</p>
                    <p className="text-sm text-muted-foreground">KB (estimated)</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <strong>Format:</strong> 
                    <span>{selectedFormat?.name} ({selectedFormat?.extension})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <strong>Languages:</strong>
                    <div className="flex gap-2">
                      {exportConfig.languages.map((langCode) => {
                        const lang = mockLanguages.find(l => l.code === langCode);
                        return (
                          <span key={langCode} className="flex items-center gap-1 bg-muted px-2 py-1 rounded text-sm">
                            <span>{lang?.flag}</span>
                            <span>{lang?.name}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  {exportConfig.namespaces.length > 0 && (
                    <div className="flex items-center gap-2">
                      <strong>Namespaces:</strong>
                      <span>{exportConfig.namespaces.join(', ')}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <strong>Status Filter:</strong>
                    <span className="capitalize">{exportConfig.filterByStatus}</span>
                  </div>
                </div>
              </div>

              {/* Preview Content */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Sample Output</h3>
                
                <div className="bg-muted/50 p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
                    {exportConfig.format === 'json' ? 
`{
  "auth": {
    "login": {
      "title": "Sign In",
      "button": "Log In"
    }
  },
  "navigation": {
    "home": "Home",
    "settings": "Settings"
  }
}` :
exportConfig.format === 'json-flat' ?
`{
  "auth.login.title": "Sign In",
  "auth.login.button": "Log In",
  "navigation.home": "Home",
  "navigation.settings": "Settings"
}` :
exportConfig.format === 'csv' ?
`key,en,es,fr
auth.login.title,Sign In,Iniciar Sesión,Se connecter
auth.login.button,Log In,Acceder,Connexion
navigation.home,Home,Inicio,Accueil` :
exportConfig.format === 'po' ?
`# Translation file for ${params.slug}
msgid ""
msgstr ""
"Content-Type: text/plain; charset=UTF-8\\n"

msgid "Sign In"
msgstr "Iniciar Sesión"

msgid "Log In"
msgstr "Acceder"` :
`# ${params.slug} translations
auth.login.title=Sign In
auth.login.button=Log In
navigation.home=Home`
                    }
                  </pre>
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => setStep('configure')}
                  className="px-4 py-2 border border-border rounded-md hover:bg-accent"
                >
                  Back
                </button>
                <button
                  onClick={handleExport}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                >
                  Start Export
                </button>
              </div>
            </motion.div>
          )}

          {step === 'exporting' && (
            <motion.div
              key="exporting"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-card border border-border rounded-lg p-6 text-center"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-center">
                  <div className="p-4 bg-primary/10 rounded-full">
                    <Package className="h-8 w-8 text-primary animate-pulse" />
                  </div>
                </div>
                
                <div>
                  <h2 className="text-xl font-semibold mb-2">Generating Export</h2>
                  <p className="text-muted-foreground">
                    Preparing your translations for download...
                  </p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{exportProgress}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${exportProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 'complete' && (
            <motion.div
              key="complete"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-card border border-border rounded-lg p-6 text-center"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-center">
                  <div className="p-4 bg-green-100 rounded-full">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </div>
                
                <div>
                  <h2 className="text-xl font-semibold mb-2">Export Complete!</h2>
                  <p className="text-muted-foreground">
                    Your translations are ready for download
                  </p>
                </div>
                
                <div className="space-y-3">
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      {selectedFormat && <selectedFormat.icon className="h-5 w-5" />}
                      <span className="font-medium">
                        {params.slug}-translations{selectedFormat?.extension}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {getEstimatedKeyCount()} keys • {exportConfig.languages.length} languages • ~{getEstimatedSize()} KB
                    </p>
                  </div>
                  
                  <div className="flex gap-3 justify-center">
                    <a
                      href={downloadUrl}
                      download
                      className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download File
                    </a>
                    <button
                      onClick={() => {
                        setStep('configure');
                        setExportProgress(0);
                        setDownloadUrl('');
                      }}
                      className="px-4 py-2 border border-border rounded-md hover:bg-accent"
                    >
                      Export Again
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}