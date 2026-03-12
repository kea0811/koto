'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import NavigationProgress from '@/components/ui/NavigationProgress';
import { apiClient, handleApiResponse } from '@/lib/utils/api-client';
import {
  LayoutGrid,
  FolderOpen,
  Key,
  FileText,
  CheckCircle,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  Moon,
  Sun,
  Monitor,
  Plus,
  Search,
  Bell,
  Bell as BellIcon,
  Shield,
  Languages,
  Upload,
  Download,
  Users,
  Zap,
  Book,
  ClipboardCheck,
  GitBranch,
  Layers,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggleButton } from '@/components/ThemeSelector';
import { onApprovalUpdate } from '@/lib/events/approvalEvents';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: number;
}

interface NavGroup {
  label?: string;
  items: NavItem[];
}

const navigationGroups: NavGroup[] = [
  {
    label: 'Main',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
      { label: 'Projects', href: '/projects', icon: FolderOpen },
      { label: 'Teams', href: '/teams', icon: Users },
    ]
  },
  {
    label: 'Translation',
    items: [
      { label: 'Translations', href: '/translations', icon: Languages },
      { label: 'Approvals', href: '/approvals', icon: ClipboardCheck },
      { label: 'Versions', href: '/versions', icon: GitBranch },
      { label: 'Environments', href: '/environments', icon: Layers },
    ]
  },
  {
    label: 'Tools',
    items: [
      { label: 'Integrations', href: '/integrations', icon: Zap },
      { label: 'Activity', href: '/activity', icon: Activity },
    ]
  },
  {
    label: 'Resources',
    items: [
      { label: 'Node.js SDK', href: '/docs/nodejs-sdk', icon: Book },
      { label: 'React SDK', href: '/docs/koto-react', icon: Book },
      { label: 'React Native SDK', href: '/docs/koto-react-native', icon: Book },
    ]
  }
];

const settingsNavigation: NavItem[] = [
  { label: 'Profile', href: '/settings/profile', icon: User },
  { label: 'AI Provider', href: '/settings', icon: Zap },
  { label: 'API Keys', href: '/settings/api-keys', icon: Key },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [canConfigureAI, setCanConfigureAI] = useState(false);
  const [reviewCount, setReviewCount] = useState<number>(0);
  const [approvalCount, setApprovalCount] = useState<number>(0);
  const [navigation, setNavigation] = useState<NavGroup[]>(navigationGroups);
  const [isTeamOwner, setIsTeamOwner] = useState(true); // Default to true to show all items initially

  // Mock user data - replace with actual user from auth
  const user = {
    name: 'John Doe',
    email: 'john@example.com',
    avatar: null,
    initials: 'JD',
  };


  // Check if user can configure AI settings and is team owner
  useEffect(() => {
    const checkUserAccess = async () => {
      try {
        // Check if user is a team owner or not part of any team
        const teamsRes = await apiClient.get('/api/teams');
        const teamsData = await handleApiResponse(teamsRes);
        const teams = teamsData.teams || [];
          
          // User can configure AI if:
          // 1. They own at least one team (can configure team settings)
          // 2. They are not part of any team (can configure personal settings)
          const ownsTeam = teams.some((team: { is_owner: boolean }) => team.is_owner);
          const notInAnyTeam = teams.length === 0;
          
          setCanConfigureAI(ownsTeam || notInAnyTeam);
          
          // User can see Versions, Approvals, and Review Queue if:
          // 1. They own at least one team
          // 2. They are not part of any team (individual user)
          setIsTeamOwner(ownsTeam || notInAnyTeam);
          
          // Filter navigation based on user role
          if (!ownsTeam && !notInAnyTeam) {
            // User is a team member (not owner) - hide restricted items
            const filteredNav = navigationGroups.map(group => ({
              ...group,
              items: group.items.filter(item =>
                !['Versions', 'Approvals', 'Environments'].includes(item.label)
              )
            }));
            setNavigation(filteredNav);
          }
      } catch (error) {
        console.error('Error checking user access:', error);
        setCanConfigureAI(false);
      }
    };
    
    checkUserAccess();
  }, []);

  // Fetch review and approval counts
  const fetchCounts = useCallback(async () => {
    // Only fetch counts if user is a team owner
    if (!isTeamOwner) return;
    
    try {
      // Fetch review count
      const reviewResponse = await apiClient.get('/api/reviews/count');
      const reviewResult = await handleApiResponse(reviewResponse);
      setReviewCount(reviewResult.count || 0);

      // Fetch approval count
      const approvalResponse = await apiClient.get('/api/approvals?filter=pending&role=approver');
      const approvalResult = await handleApiResponse(approvalResponse);
      const pendingCount = approvalResult.approvals?.filter((a: { can_approve: boolean }) => a.can_approve).length || 0;
      setApprovalCount(pendingCount);

      // Update navigation with badges
      setNavigation(groups => groups.map(group => ({
        ...group,
        items: group.items.map(item => {
          if (item.label === 'Approvals') {
            // Combine both approval count and review count
            const totalCount = pendingCount + (reviewResult.count || 0);
            return { ...item, badge: totalCount > 0 ? totalCount : undefined };
          }
          return item;
        })
      })));
    } catch (error) {
      console.error('Failed to fetch counts:', error);
    }
  }, [isTeamOwner]);

  useEffect(() => {
    fetchCounts();
    // Refresh counts every 30 seconds
    const interval = setInterval(fetchCounts, 30000);

    // Listen for approval updates
    const cleanup = onApprovalUpdate(() => {
      fetchCounts();
    });

    return () => {
      clearInterval(interval);
      cleanup();
    };
  }, [fetchCounts]);

  // Theme mode is now managed by ThemeContext, so we don't need local theme state

  const handleLogout = () => {
    router.push('/logout');
  };

  // Navigation handler is no longer needed since we use Link components

  const isActive = (href: string) => {
    if (href === '/projects' && pathname?.startsWith('/projects')) return true;
    if (href === '/integrations' && pathname?.startsWith('/integrations')) return true;
    if (href === '/settings/profile' && pathname?.startsWith('/settings')) return true;
    return pathname === href;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      {/* Navigation progress indicator */}
      <NavigationProgress />
      
      {/* Mobile menu overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          width: sidebarOpen ? 260 : 72,
        }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className={cn(
          "fixed top-0 left-0 z-40 h-full",
          "bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-950",
          "border-r border-gray-200 dark:border-gray-800",
          "shadow-2xl shadow-gray-200/50 dark:shadow-black/50",
          "transition-transform duration-200 ease-in-out lg:translate-x-0",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
            <Link href="/projects" className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-black to-gray-700 dark:from-white dark:to-gray-300 rounded-xl flex items-center justify-center shadow-lg">
                <Languages className="w-5 h-5 text-white dark:text-black" />
              </div>
              {sidebarOpen && (
                <div>
                  <span className="text-lg font-bold text-black dark:text-white">
                    Koto
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Translation Platform</p>
                </div>
              )}
            </Link>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden lg:block p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Menu className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <X className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-2 py-3 space-y-4 overflow-y-auto">
            {navigation.map((group, groupIndex) => (
              <div key={groupIndex}>
                {sidebarOpen && group.label && (
                  <p className="px-2 mb-2 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                    {group.label}
                  </p>
                )}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = isActive(item.href);
                    
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        prefetch={true}
                        className={cn(
                          "flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm font-medium transition-colors relative w-full",
                          active
                            ? "bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-800/50 text-black dark:text-white shadow-sm"
                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-100"
                        )}
                      >
                        <div className={cn(
                          "p-1 rounded-md",
                          active
                            ? "bg-black dark:bg-white text-white dark:text-black" 
                            : "bg-gray-100 dark:bg-gray-800"
                        )}>
                          <item.icon className="w-3.5 h-3.5" />
                        </div>
                        {sidebarOpen && (
                          <>
                            <span className="flex-1">
                              {item.label}
                            </span>
                            {item.badge && (
                              <span className="px-2 py-0.5 text-xs font-medium bg-red-500 text-white rounded-full animate-pulse">
                                {item.badge}
                              </span>
                            )}
                          </>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Settings section */}
          <div className="border-t border-gray-200 dark:border-gray-800">
            <div className="px-2 py-3 space-y-1">
              {sidebarOpen && (
                <p className="px-2 mb-2 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                  Settings
                </p>
              )}
              {settingsNavigation
                .filter((item) => {
                  // Hide AI Provider for users without configuration access
                  if (item.label === 'AI Provider' && !canConfigureAI) {
                    return false;
                  }
                  return true;
                })
                .map((item) => {
                const active = pathname === item.href;
                
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    prefetch={true}
                    className={cn(
                      "flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm font-medium transition-colors relative w-full",
                      active
                        ? "bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-800/50 text-black dark:text-white shadow-sm"
                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-100"
                    )}
                  >
                    <div className={cn(
                      "p-1 rounded-md",
                      active
                        ? "bg-black dark:bg-white text-white dark:text-black" 
                        : "bg-gray-100 dark:bg-gray-800"
                    )}>
                      <item.icon className="w-3.5 h-3.5" />
                    </div>
                    {sidebarOpen && (
                      <>
                        <span className="flex-1">
                          {item.label}
                        </span>
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
          
          {/* Logout section */}
          <div className="border-t border-gray-200 dark:border-gray-800">
            <div className="px-2 py-3">
              <button
                onClick={handleLogout}
                className="flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm font-medium transition-all duration-200 text-gray-600 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 w-full group"
              >
                <div className="p-1 rounded-md transition-colors bg-gray-100 dark:bg-gray-800 group-hover:bg-red-100 dark:group-hover:bg-red-900/30">
                  <LogOut className="w-3.5 h-3.5" />
                </div>
                {sidebarOpen && <span className="flex-1 text-left">Logout</span>}
              </button>
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Main content */}
      <div
        className={cn(
          "transition-all duration-200 ease-in-out relative",
          sidebarOpen ? "lg:ml-[260px]" : "lg:ml-[72px]"
        )}
      >
        {/* Loading overlay - removed for performance */}
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50 shadow-sm">
          <div className="flex items-center justify-between h-14 px-4 sm:px-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 rounded-md hover:bg-theme-hover transition-colors"
              >
                <Menu className="w-4 h-4 text-theme-muted" />
              </button>
              
              {/* Search */}
              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-theme-muted" />
                  <input
                    type="text"
                    placeholder="Search..."
                    className="pl-9 pr-3 py-1.5 w-48 lg:w-64 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all"
                    onFocus={() => setSearchOpen(true)}
                    onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
                  />
                  <kbd className="absolute right-2 top-1/2 -translate-y-1/2 hidden sm:inline-flex h-5 items-center gap-0.5 rounded border border-theme-border bg-theme-background px-1.5 font-mono text-[10px] text-theme-muted">
                    ⌘K
                  </kbd>
                </div>
                
                {/* Search dropdown */}
                <AnimatePresence>
                  {searchOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full left-0 right-0 mt-1 bg-theme-card rounded-md shadow-lg border border-theme-border overflow-hidden"
                    >
                      <div className="p-2">
                        <p className="px-2 py-1 text-xs font-medium text-theme-muted">
                          Recent searches
                        </p>
                        <div className="space-y-0.5">
                          {['checkout.payment.title', 'common.button.save'].map((search) => (
                            <button
                              key={search}
                              className="w-full text-left px-2 py-1.5 rounded text-sm text-theme-foreground hover:bg-theme-hover"
                            >
                              {search}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Quick actions */}
              <button 
                onClick={() => router.push('/translations')}
                title="Create new translation"
                className="p-1.5 rounded-md hover:bg-theme-hover transition-colors"
              >
                <Plus className="w-4 h-4 text-theme-muted" />
              </button>
              
              {/* Notifications - Currently disabled */}
              <button 
                onClick={() => {
                  // Notifications feature removed - could show a toast here
                  console.log('Notifications feature not available');
                }}
                title="Notifications"
                className="relative p-1.5 rounded-md hover:bg-theme-hover transition-colors opacity-50 cursor-not-allowed"
                disabled
              >
                <Bell className="w-4 h-4 text-theme-muted" />
              </button>

              {/* Theme mode switcher (light/dark/system) */}
              <ThemeToggle 
                showDropdown={true} 
                iconSize={16} 
                className="p-1.5" 
              />

              {/* Theme color selector */}
              <ThemeToggleButton />

              {/* User menu */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-md hover:bg-theme-hover transition-colors"
                >
                  <div className="w-7 h-7 bg-black dark:bg-white rounded-lg flex items-center justify-center text-white dark:text-black text-xs font-medium shadow-md">
                    {user.initials}
                  </div>
                  <ChevronDown className="w-3 h-3 text-theme-muted" />
                </button>

                {/* User dropdown */}
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full right-0 mt-1 w-48 bg-theme-card rounded-md shadow-lg border border-theme-border overflow-hidden"
                    >
                      <div className="p-3 border-b border-theme-border">
                        <p className="text-sm font-medium text-theme-foreground">{user.name}</p>
                        <p className="text-xs text-theme-muted">{user.email}</p>
                      </div>
                      <div className="p-1">
                        <Link
                          href="/settings/profile"
                          className="flex items-center gap-2 px-2 py-1.5 rounded text-sm text-theme-foreground hover:bg-theme-hover"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <User className="w-3 h-3" />
                          Profile
                        </Link>
                        <button
                          onClick={() => {
                            setUserMenuOpen(false);
                            handleLogout();
                          }}
                          className="flex items-center gap-2 px-2 py-1.5 rounded text-sm text-theme-foreground hover:bg-theme-hover w-full"
                        >
                          <LogOut className="w-3 h-3" />
                          Logout
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-x-hidden">
          <div className="px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}