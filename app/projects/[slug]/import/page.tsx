'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  FileText,
  Download,
  CheckCircle,
  AlertCircle,
  X,
  ArrowLeft,
  Settings,
  Globe,
  FileJson,
  FileSpreadsheet,
  FileCode,
  Info,
  RefreshCw,
  Eye,
} from 'lucide-react';
import Link from 'next/link';
import { pageVariants, cardVariants, fadeInVariants, listItemVariants } from '@/lib/motion';

// Mock data for import preview
const mockImportPreview = {
  totalKeys: 45,
  newKeys: 12,
  updatedKeys: 33,
  languages: ['Spanish', 'French'],
  conflicts: [
    {
      keyPath: 'auth.login.title',
      language: 'Spanish',
      current: 'Iniciar Sesión',
      incoming: 'Acceder',
      action: 'replace',
    },
    {
      keyPath: 'navigation.home',
      language: 'French',
      current: 'Accueil',
      incoming: 'Page d\'accueil',
      action: 'skip',
    },
  ],
  sample: [
    {
      keyPath: 'checkout.payment.title',
      namespace: 'checkout',
      translations: {
        es: 'Información de Pago',
        fr: 'Informations de Paiement',
      },
    },
    {
      keyPath: 'product.reviews.empty',
      namespace: 'product',
      translations: {
        es: 'No hay reseñas aún',
        fr: 'Aucun avis pour le moment',
      },
    },
  ],
};

const supportedFormats = [
  {
    id: 'json',
    name: 'JSON',
    description: 'Standard JSON format with nested keys',
    icon: FileJson,
    example: '{"auth": {"login": {"title": "Sign In"}}}',
  },
  {
    id: 'csv',
    name: 'CSV',
    description: 'Comma-separated values with key and language columns',
    icon: FileSpreadsheet,
    example: 'key,en,es,fr\nauth.login.title,Sign In,Iniciar Sesión,Se connecter',
  },
  {
    id: 'xlsx',
    name: 'Excel',
    description: 'Excel spreadsheet format',
    icon: FileSpreadsheet,
    example: 'Excel file with columns: Key, English, Spanish, French',
  },
  {
    id: 'po',
    name: 'Gettext PO',
    description: 'GNU gettext Portable Object format',
    icon: FileCode,
    example: 'msgid "Sign In"\nmsgstr "Iniciar Sesión"',
  },
];

export default function ImportPage({ params }: { params: { slug: string } }) {
  const [step, setStep] = useState<'upload' | 'configure' | 'preview' | 'importing' | 'complete'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [importConfig, setImportConfig] = useState({
    format: 'json',
    conflictResolution: 'replace',
    createMissingKeys: true,
    namespace: '',
    targetLanguages: [] as string[],
  });
  const [conflicts, setConflicts] = useState(mockImportPreview.conflicts);
  const [importProgress, setImportProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleImport = async () => {
    setStep('importing');
    
    // Simulate import progress
    for (let i = 0; i <= 100; i += 10) {
      setImportProgress(i);
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    setStep('complete');
  };

  const updateConflictAction = (index: number, action: 'replace' | 'skip' | 'merge') => {
    const newConflicts = [...conflicts];
    newConflicts[index].action = action;
    setConflicts(newConflicts);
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
            <h1 className="text-3xl font-bold text-foreground">Import Translations</h1>
            <p className="mt-2 text-muted-foreground">
              Import translations from files into {params.slug}
            </p>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-8">
              {[
                { id: 'upload', label: 'Upload', icon: Upload },
                { id: 'configure', label: 'Configure', icon: Settings },
                { id: 'preview', label: 'Preview', icon: Eye },
                { id: 'importing', label: 'Import', icon: RefreshCw },
                { id: 'complete', label: 'Complete', icon: CheckCircle },
              ].map((stepItem, index) => {
                const Icon = stepItem.icon;
                const isActive = step === stepItem.id;
                const isCompleted = ['upload', 'configure', 'preview'].includes(stepItem.id) && 
                  ['importing', 'complete'].includes(step);
                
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
                width: step === 'upload' ? '20%' : 
                       step === 'configure' ? '40%' : 
                       step === 'preview' ? '60%' : 
                       step === 'importing' ? '80%' : '100%' 
              }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 'upload' && (
            <motion.div
              key="upload"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-6"
            >
              {/* Supported Formats */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Supported Formats</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {supportedFormats.map((format) => {
                    const Icon = format.icon;
                    return (
                      <div key={format.id} className="border border-border rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-2">
                          <Icon className="h-5 w-5 text-primary" />
                          <h3 className="font-medium">{format.name}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{format.description}</p>
                        <code className="text-xs bg-muted p-2 rounded block overflow-x-auto">
                          {format.example}
                        </code>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* File Upload */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Upload File</h2>
                
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center ${
                    dragActive 
                      ? 'border-primary bg-primary/5' 
                      : 'border-muted-foreground/30'
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  {selectedFile ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-center">
                        <div className="p-3 bg-green-100 rounded-full">
                          <FileText className="h-8 w-8 text-green-600" />
                        </div>
                      </div>
                      <div>
                        <p className="font-medium">{selectedFile.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(selectedFile.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <div className="flex gap-3 justify-center">
                        <button
                          onClick={() => setStep('configure')}
                          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                        >
                          Continue
                        </button>
                        <button
                          onClick={() => setSelectedFile(null)}
                          className="px-4 py-2 border border-border rounded-md hover:bg-accent"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-center">
                        <div className="p-3 bg-muted rounded-full">
                          <Upload className="h-8 w-8 text-muted-foreground" />
                        </div>
                      </div>
                      <div>
                        <p className="text-lg font-medium">Drop your file here</p>
                        <p className="text-muted-foreground">or click to browse</p>
                      </div>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 border border-border rounded-md hover:bg-accent"
                      >
                        Choose File
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        accept=".json,.csv,.xlsx,.po"
                        onChange={handleFileSelect}
                      />
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {step === 'configure' && (
            <motion.div
              key="configure"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-card border border-border rounded-lg p-6"
            >
              <h2 className="text-xl font-semibold mb-6">Import Configuration</h2>
              
              <div className="space-y-6">
                <div>
                  <label htmlFor="format" className="block text-sm font-medium mb-2">
                    File Format
                  </label>
                  <select
                    id="format"
                    className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                    value={importConfig.format}
                    onChange={(e) => setImportConfig({ ...importConfig, format: e.target.value })}
                  >
                    {supportedFormats.map((format) => (
                      <option key={format.id} value={format.id}>
                        {format.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="namespace" className="block text-sm font-medium mb-2">
                    Target Namespace (Optional)
                  </label>
                  <input
                    id="namespace"
                    type="text"
                    className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                    value={importConfig.namespace}
                    onChange={(e) => setImportConfig({ ...importConfig, namespace: e.target.value })}
                    placeholder="e.g., auth, navigation"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Leave empty to use existing namespaces from the file
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Conflict Resolution
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="replace"
                        value="replace"
                        checked={importConfig.conflictResolution === 'replace'}
                        onChange={(e) => setImportConfig({ ...importConfig, conflictResolution: e.target.value })}
                      />
                      <label htmlFor="replace" className="text-sm">
                        Replace existing translations
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="skip"
                        value="skip"
                        checked={importConfig.conflictResolution === 'skip'}
                        onChange={(e) => setImportConfig({ ...importConfig, conflictResolution: e.target.value })}
                      />
                      <label htmlFor="skip" className="text-sm">
                        Skip existing translations
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        id="prompt"
                        value="prompt"
                        checked={importConfig.conflictResolution === 'prompt'}
                        onChange={(e) => setImportConfig({ ...importConfig, conflictResolution: e.target.value })}
                      />
                      <label htmlFor="prompt" className="text-sm">
                        Prompt for each conflict
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="createMissingKeys"
                    checked={importConfig.createMissingKeys}
                    onChange={(e) => setImportConfig({ ...importConfig, createMissingKeys: e.target.checked })}
                  />
                  <label htmlFor="createMissingKeys" className="text-sm">
                    Create missing translation keys
                  </label>
                </div>

                <div className="flex justify-between">
                  <button
                    onClick={() => setStep('upload')}
                    className="px-4 py-2 border border-border rounded-md hover:bg-accent"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => setStep('preview')}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                  >
                    Preview Import
                  </button>
                </div>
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
              {/* Import Summary */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Import Preview</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <p className="text-2xl font-bold text-primary">{mockImportPreview.totalKeys}</p>
                    <p className="text-sm text-muted-foreground">Total Keys</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{mockImportPreview.newKeys}</p>
                    <p className="text-sm text-muted-foreground">New Keys</p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{mockImportPreview.updatedKeys}</p>
                    <p className="text-sm text-muted-foreground">Updated Keys</p>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <p className="text-2xl font-bold text-yellow-600">{conflicts.length}</p>
                    <p className="text-sm text-muted-foreground">Conflicts</p>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-muted-foreground">
                    Languages: {mockImportPreview.languages.join(', ')}
                  </p>
                </div>
              </div>

              {/* Conflicts */}
              {conflicts.length > 0 && (
                <div className="bg-card border border-border rounded-lg p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <AlertCircle className="h-5 w-5 text-yellow-600" />
                    <h3 className="text-lg font-semibold">Conflicts Detected</h3>
                  </div>
                  
                  <div className="space-y-4">
                    {conflicts.map((conflict, index) => (
                      <div key={index} className="border border-border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <p className="font-medium">{conflict.keyPath}</p>
                            <p className="text-sm text-muted-foreground">{conflict.language}</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">
                              Current
                            </p>
                            <p className="text-sm p-2 bg-muted/50 rounded">{conflict.current}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">
                              Incoming
                            </p>
                            <p className="text-sm p-2 bg-primary/5 border border-primary/20 rounded">
                              {conflict.incoming}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateConflictAction(index, 'replace')}
                            className={`px-3 py-1 text-xs rounded ${
                              conflict.action === 'replace'
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border hover:bg-accent'
                            }`}
                          >
                            Replace
                          </button>
                          <button
                            onClick={() => updateConflictAction(index, 'skip')}
                            className={`px-3 py-1 text-xs rounded ${
                              conflict.action === 'skip'
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border hover:bg-accent'
                            }`}
                          >
                            Skip
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sample Data */}
              <div className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Sample Data</h3>
                
                <div className="space-y-3">
                  {mockImportPreview.sample.map((item, index) => (
                    <div key={index} className="border border-border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-sm">{item.keyPath}</span>
                        <span className="text-xs text-muted-foreground">{item.namespace}</span>
                      </div>
                      <div className="space-y-1">
                        {Object.entries(item.translations).map(([lang, text]) => (
                          <div key={lang} className="flex items-center gap-2 text-sm">
                            <span className="w-6 text-muted-foreground uppercase">{lang}:</span>
                            <span>{text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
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
                  onClick={handleImport}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                >
                  Start Import
                </button>
              </div>
            </motion.div>
          )}

          {step === 'importing' && (
            <motion.div
              key="importing"
              variants={cardVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-card border border-border rounded-lg p-6 text-center"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-center">
                  <div className="p-4 bg-primary/10 rounded-full">
                    <RefreshCw className="h-8 w-8 text-primary animate-spin" />
                  </div>
                </div>
                
                <div>
                  <h2 className="text-xl font-semibold mb-2">Importing Translations</h2>
                  <p className="text-muted-foreground">
                    Please wait while we import your translations...
                  </p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{importProgress}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${importProgress}%` }}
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
                  <h2 className="text-xl font-semibold mb-2">Import Complete!</h2>
                  <p className="text-muted-foreground">
                    Successfully imported {mockImportPreview.totalKeys} translation keys
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-green-50 rounded-lg">
                    <p className="text-lg font-bold text-green-600">{mockImportPreview.newKeys}</p>
                    <p className="text-sm text-muted-foreground">Keys Created</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-lg font-bold text-blue-600">{mockImportPreview.updatedKeys}</p>
                    <p className="text-sm text-muted-foreground">Keys Updated</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-lg font-bold text-gray-600">{conflicts.filter(c => c.action === 'skip').length}</p>
                    <p className="text-sm text-muted-foreground">Keys Skipped</p>
                  </div>
                </div>
                
                <div className="flex gap-3 justify-center">
                  <Link
                    href={`/projects/${params.slug}/keys`}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                  >
                    View Translations
                  </Link>
                  <button
                    onClick={() => {
                      setStep('upload');
                      setSelectedFile(null);
                      setImportProgress(0);
                    }}
                    className="px-4 py-2 border border-border rounded-md hover:bg-accent"
                  >
                    Import More
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}