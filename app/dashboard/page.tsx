'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { apiClient, handleApiResponse } from '@/lib/utils/api-client';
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
import { ActivityFormatter } from '@/components/ActivityFormatter';
import Link from 'next/link';
import { pageVariants, cardVariants } from '@/lib/motion';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface DashboardStats {
  totalProjects: number;
  activeTranslations: number;
  pendingReviews: number;
  teamMembers: number;
}

interface RecentProject {
  id: string;
  name: string;
  slug: string;
  progress: number;
  keys: number;
  lastUpdated: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0,
    activeTranslations: 0,
    pendingReviews: 0,
    teamMembers: 0,
  });
  const [recentProjects, setRecentProjects] = useState<RecentProject[]>([]);
  const [recentActivity, setRecentActivity] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      // Fetch dashboard data from API
      const response = await apiClient.get('/api/dashboard');
      const result = await handleApiResponse(response);

      setStats(result.stats);

      setRecentProjects(
        (result.recentProjects || []).map(project => {
          let lastUpdated = 'Recently';
          if (project.updated_at) {
            try {
              const date = new Date(project.updated_at);
              if (!isNaN(date.getTime())) {
                lastUpdated = date.toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                });
              }
            } catch (error) {
              console.error('Error parsing date:', project.updated_at);
            }
          }
          
          return {
            id: project.id,
            name: project.name,
            slug: project.slug,
            progress: 0, // Would calculate from translations
            keys: 0, // Would count from translations
            lastUpdated,
          };
        })
      );

      setRecentActivity(result.recentActivities || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      label: 'Total Projects',
      value: stats.totalProjects.toString(),
      change: '+0',
      trend: 'neutral' as const,
      icon: FolderOpen,
      color: 'from-blue-500 to-cyan-500',
    },
    {
      label: 'Active Translations',
      value: stats.activeTranslations.toString(),
      change: '+0',
      trend: 'neutral' as const,
      icon: Languages,
      color: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Pending Reviews',
      value: stats.pendingReviews.toString(),
      change: '0',
      trend: 'neutral' as const,
      icon: Clock,
      color: 'from-amber-500 to-orange-500',
    },
    {
      label: 'Team Members',
      value: stats.teamMembers.toString(),
      change: '0',
      trend: 'neutral' as const,
      icon: Users,
      color: 'from-violet-500 to-purple-500',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="w-full"
    >
      <div className="w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's an overview of your translation projects.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat, index) => (
            <motion.div
              key={stat.label}
              variants={cardVariants}
              initial="initial"
              animate="animate"
              custom={index}
              whileHover={{ scale: 1.02 }}
              className="relative overflow-hidden bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700"
            >
              <div className="absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8">
                <div className={`w-full h-full bg-gradient-to-br ${stat.color} opacity-10 rounded-full`} />
              </div>
              
              <div className="relative">
                <div className="flex items-center justify-between mb-2">
                  <stat.icon className={`h-8 w-8 bg-gradient-to-br ${stat.color} bg-clip-text text-transparent`} />
                  {stat.trend === 'up' && (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  )}
                  {stat.trend === 'down' && (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  )}
                </div>
                
                <div className="mb-1">
                  <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
                
                {stat.trend !== 'neutral' && (
                  <div className={`text-xs font-medium ${
                    stat.trend === 'up' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {stat.change} from last month
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Projects */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground">Recent Projects</h2>
                <Link 
                  href="/projects" 
                  className="text-sm text-primary hover:underline flex items-center gap-1"
                >
                  View all
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              
              {recentProjects.length === 0 ? (
                <div className="text-center py-8">
                  <FolderOpen className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
                  <p className="text-gray-600 dark:text-gray-400">No projects yet</p>
                  <Link href="/projects" className="text-gray-900 dark:text-gray-100 hover:underline text-sm mt-2 inline-block">
                    Create your first project
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentProjects.map((project) => (
                    <Link
                      key={project.id}
                      href={`/projects/${project.slug}`}
                      className="block p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-foreground">{project.name}</h3>
                        <span className="text-xs text-muted-foreground">
                          {project.lastUpdated}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">
                          {project.keys} keys
                        </span>
                        <span className="text-sm font-medium">
                          {project.progress}%
                        </span>
                      </div>
                      
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full transition-all"
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div>
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
                <Link 
                  href="/activity" 
                  className="text-sm text-primary hover:underline flex items-center gap-1"
                >
                  View all
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              
              {recentActivity.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">No recent activity</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentActivity.map((activity, index) => (
                    <ActivityFormatter key={index} activity={activity} />
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="mt-6 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl p-6 text-white">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5" />
                <h3 className="font-semibold">Quick Actions</h3>
              </div>
              
              <div className="space-y-2">
                <Link 
                  href="/projects"
                  className="block w-full text-left px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm"
                >
                  Create New Project
                </Link>
                <Link 
                  href="/translations"
                  className="block w-full text-left px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm"
                >
                  Add Translations
                </Link>
                <Link 
                  href="/review"
                  className="block w-full text-left px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-sm"
                >
                  Review Pending Items
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}