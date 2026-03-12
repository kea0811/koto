'use client';

import { motion } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Users, 
  FolderOpen, 
  Languages,
  CheckCircle,
  Clock,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { pageVariants, cardVariants } from '@/lib/motion';

// Mock data
const stats = [
  {
    label: 'Total Projects',
    value: '12',
    change: '+2',
    trend: 'up',
    icon: FolderOpen,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    label: 'Active Translations',
    value: '3,456',
    change: '+124',
    trend: 'up',
    icon: Languages,
    color: 'from-emerald-500 to-teal-500',
  },
  {
    label: 'Pending Reviews',
    value: '28',
    change: '-5',
    trend: 'down',
    icon: Clock,
    color: 'from-amber-500 to-orange-500',
  },
  {
    label: 'Team Members',
    value: '24',
    change: '+3',
    trend: 'up',
    icon: Users,
    color: 'from-violet-500 to-purple-500',
  },
];

const recentProjects = [
  {
    name: 'E-commerce Platform',
    progress: 78,
    status: 'active',
    keys: 234,
    lastUpdated: '2 hours ago',
  },
  {
    name: 'Mobile App',
    progress: 92,
    status: 'review',
    keys: 156,
    lastUpdated: '5 hours ago',
  },
  {
    name: 'Marketing Website',
    progress: 100,
    status: 'completed',
    keys: 89,
    lastUpdated: '1 day ago',
  },
];

const recentActivity = [
  {
    user: 'Sarah Chen',
    action: 'approved translation',
    target: 'checkout.payment.success',
    time: '5 minutes ago',
    type: 'success',
  },
  {
    user: 'Mike Johnson',
    action: 'requested review for',
    target: 'onboarding.welcome.title',
    time: '15 minutes ago',
    type: 'warning',
  },
  {
    user: 'Emma Wilson',
    action: 'updated translation',
    target: 'dashboard.stats.total',
    time: '1 hour ago',
    type: 'info',
  },
];

export default function DashboardPage() {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="space-y-6 p-4 max-w-7xl mx-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-400 bg-clip-text text-transparent">
            Welcome back, John!
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Here's what's happening with your translations today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            Download Report
          </button>
          <Link
            href="/projects/new"
            className="px-3 py-2 text-sm bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-lg hover:shadow-lg hover:shadow-violet-500/25 transition-all duration-200 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            New Project
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            variants={cardVariants}
            custom={index}
            className="relative group"
          >
            <div className={`absolute inset-0 bg-gradient-to-r ${stat.color} opacity-0 group-hover:opacity-100 rounded-2xl blur-xl transition-opacity duration-300`} />
            <div className="relative bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 hover:border-violet-200 dark:hover:border-violet-700 transition-all duration-200">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
                    {stat.value}
                  </p>
                  <div className="mt-2 flex items-center gap-1">
                    {stat.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-500" />
                    )}
                    <span className={`text-sm font-medium ${
                      stat.trend === 'up' ? 'text-emerald-500' : 'text-red-500'
                    }`}>
                      {stat.change}
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">vs last week</span>
                  </div>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-r ${stat.color} bg-opacity-10`}>
                  <stat.icon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Projects */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Projects</h2>
            <Link
              href="/projects"
              className="text-sm text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-4">
            {recentProjects.map((project) => (
              <div
                key={project.name}
                className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-violet-200 dark:hover:border-violet-700 transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {project.name}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {project.keys} keys • Updated {project.lastUpdated}
                    </p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                    project.status === 'active' 
                      ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                      : project.status === 'review'
                      ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                      : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                  }`}>
                    {project.status}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600 dark:text-gray-400">Progress</span>
                    <span className="font-medium text-gray-900 dark:text-white">{project.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${project.progress}%` }}
                      transition={{ duration: 1, delay: 0.2 }}
                      className={`h-full rounded-full bg-gradient-to-r ${
                        project.progress === 100
                          ? 'from-emerald-500 to-teal-500'
                          : project.progress > 80
                          ? 'from-blue-500 to-cyan-500'
                          : 'from-violet-500 to-purple-500'
                      }`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Activity Feed</h2>
            <Link
              href="/activity"
              className="text-sm text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className={`mt-1 p-2 rounded-lg ${
                  activity.type === 'success'
                    ? 'bg-emerald-100 dark:bg-emerald-900/30'
                    : activity.type === 'warning'
                    ? 'bg-amber-100 dark:bg-amber-900/30'
                    : 'bg-blue-100 dark:bg-blue-900/30'
                }`}>
                  {activity.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : activity.type === 'warning' ? (
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 dark:text-white">
                    <span className="font-semibold">{activity.user}</span>
                    {' '}{activity.action}{' '}
                    <span className="font-mono text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                      {activity.target}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {activity.time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}