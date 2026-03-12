'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  Key, 
  Users, 
  FolderOpen, 
  Settings, 
  FileText, 
  Download, 
  Upload,
  Plus,
  BarChart,
  Clock,
  CheckCircle
} from 'lucide-react';
import { pageVariants, listItemVariants } from '@/lib/motion';

interface ProjectDetailPageProps {
  params: { slug: string };
}

// Mock data - replace with API call
const mockProject = {
  id: '1',
  name: 'E-commerce Platform',
  slug: 'e-commerce-platform',
  description: 'Main e-commerce website translations',
  createdAt: '2024-01-15',
  stats: {
    totalKeys: 234,
    translatedKeys: 183,
    reviewedKeys: 156,
    approvedKeys: 142,
    namespaces: 5,
    members: 8,
  },
  namespaces: [
    { id: '1', name: 'common', description: 'Common UI elements', keys: 45 },
    { id: '2', name: 'products', description: 'Product related texts', keys: 78 },
    { id: '3', name: 'checkout', description: 'Checkout flow', keys: 56 },
    { id: '4', name: 'account', description: 'User account pages', keys: 34 },
    { id: '5', name: 'emails', description: 'Email templates', keys: 21 },
  ],
  recentActivity: [
    { id: '1', action: 'Translation approved', key: 'checkout.payment.title', user: 'John Doe', time: '2 hours ago' },
    { id: '2', action: 'Key created', key: 'products.new.label', user: 'Jane Smith', time: '5 hours ago' },
    { id: '3', action: 'Translation updated', key: 'common.button.save', user: 'Mike Johnson', time: '1 day ago' },
  ],
};

export default function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const [showNamespaceModal, setShowNamespaceModal] = useState(false);

  const completionRate = Math.round((mockProject.stats.approvedKeys / mockProject.stats.totalKeys) * 100);

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="min-h-screen bg-background"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground">{mockProject.name}</h1>
              <p className="mt-2 text-muted-foreground">{mockProject.description}</p>
            </div>
            <div className="flex gap-2">
              <Link
                href={`/projects/${params.slug}/keys`}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90"
              >
                <Key className="h-4 w-4 mr-2" />
                Manage Keys
              </Link>
              <button className="p-2 border border-input rounded-md hover:bg-accent">
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <motion.div
            variants={listItemVariants}
            className="bg-card border border-border rounded-lg p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Keys</p>
                <p className="text-2xl font-semibold">{mockProject.stats.totalKeys}</p>
              </div>
              <Key className="h-8 w-8 text-muted-foreground" />
            </div>
          </motion.div>

          <motion.div
            variants={listItemVariants}
            className="bg-card border border-border rounded-lg p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completion</p>
                <p className="text-2xl font-semibold">{completionRate}%</p>
              </div>
              <BarChart className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="mt-2">
              <div className="w-full bg-secondary rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
            </div>
          </motion.div>

          <motion.div
            variants={listItemVariants}
            className="bg-card border border-border rounded-lg p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Namespaces</p>
                <p className="text-2xl font-semibold">{mockProject.stats.namespaces}</p>
              </div>
              <FolderOpen className="h-8 w-8 text-muted-foreground" />
            </div>
          </motion.div>

          <motion.div
            variants={listItemVariants}
            className="bg-card border border-border rounded-lg p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Team Members</p>
                <p className="text-2xl font-semibold">{mockProject.stats.members}</p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Namespaces */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Namespaces</h2>
              <button
                onClick={() => setShowNamespaceModal(true)}
                className="inline-flex items-center px-3 py-1 text-sm border border-input rounded-md hover:bg-accent"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add
              </button>
            </div>
            <div className="space-y-3">
              {mockProject.namespaces.map((namespace) => (
                <motion.div
                  key={namespace.id}
                  variants={listItemVariants}
                  className="bg-card border border-border rounded-lg p-4 hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{namespace.name}</h3>
                      <p className="text-sm text-muted-foreground">{namespace.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{namespace.keys} keys</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Quick Actions & Recent Activity */}
          <div className="space-y-8">
            {/* Quick Actions */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
              <div className="space-y-2">
                <Link
                  href={`/projects/${params.slug}/import`}
                  className="flex items-center gap-3 p-3 bg-card border border-border rounded-lg hover:bg-accent transition-colors"
                >
                  <Upload className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Import Translations</span>
                </Link>
                <Link
                  href={`/projects/${params.slug}/export`}
                  className="flex items-center gap-3 p-3 bg-card border border-border rounded-lg hover:bg-accent transition-colors"
                >
                  <Download className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Export Translations</span>
                </Link>
                <Link
                  href="/activity"
                  className="flex items-center gap-3 p-3 bg-card border border-border rounded-lg hover:bg-accent transition-colors"
                >
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">View Full Activity Log</span>
                </Link>
              </div>
            </div>

            {/* Recent Activity */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
              <div className="space-y-3">
                {mockProject.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3 text-sm">
                    <div className="mt-1">
                      {activity.action.includes('approved') ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{activity.action}</p>
                      <p className="text-muted-foreground">
                        {activity.key} • {activity.user}
                      </p>
                      <p className="text-xs text-muted-foreground">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Namespace Modal */}
        {showNamespaceModal && (
          <CreateNamespaceModal onClose={() => setShowNamespaceModal(false)} />
        )}
      </div>
    </motion.div>
  );
}

function CreateNamespaceModal({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement API call
    console.log('Creating namespace:', formData);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-background rounded-lg p-6 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-semibold mb-4">Create Namespace</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium mb-1">
              Namespace Name
            </label>
            <input
              id="name"
              type="text"
              required
              className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., common, products, checkout"
            />
          </div>
          
          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-1">
              Description (Optional)
            </label>
            <textarea
              id="description"
              className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief description of this namespace..."
            />
          </div>
          
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-input rounded-md hover:bg-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              Create Namespace
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}