'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Globe,
  Bell,
  Shield,
  Key,
  Palette,
  Monitor,
  Moon,
  Sun,
  Save,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import { pageVariants, cardVariants, fadeInVariants } from '@/lib/motion';

// Mock user data
const mockUser = {
  id: '1',
  name: 'John Doe',
  email: 'john.doe@example.com',
  avatar: '',
  timezone: 'America/New_York',
  language: 'en',
  theme: 'system',
  notifications: {
    email: {
      translationUpdates: true,
      reviewRequests: true,
      projectInvites: true,
      weeklyDigest: false,
    },
    browser: {
      translationUpdates: false,
      reviewRequests: true,
      projectInvites: true,
    },
  },
  preferences: {
    defaultLanguage: 'en',
    showKeyPaths: true,
    compactView: false,
    autoSave: true,
  },
};

const timezones = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'Greenwich Mean Time (GMT)' },
  { value: 'Europe/Paris', label: 'Central European Time (CET)' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST)' },
  { value: 'Asia/Shanghai', label: 'China Standard Time (CST)' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET)' },
];

const languages = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'ja', label: 'Japanese' },
  { value: 'zh', label: 'Chinese' },
];

export default function ProfileSettingsPage() {
  const [user, setUser] = useState(mockUser);
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    current: '',
    new: '',
    confirm: '',
  });
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const handleSave = async () => {
    setSaveStatus('saving');
    
    // Simulate API call
    setTimeout(() => {
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }, 1000);
  };

  const handlePasswordChange = async () => {
    if (passwordForm.new !== passwordForm.confirm) {
      alert('New passwords do not match');
      return;
    }
    
    // TODO: Implement password change API call
    console.log('Changing password...');
    setPasswordForm({ current: '', new: '', confirm: '' });
  };

  const updateUser = (updates: Partial<typeof user>) => {
    setUser({ ...user, ...updates });
  };

  const updateNotifications = (category: 'email' | 'browser', key: string, value: boolean) => {
    setUser({
      ...user,
      notifications: {
        ...user.notifications,
        [category]: {
          ...user.notifications[category],
          [key]: value,
        },
      },
    });
  };

  const updatePreferences = (key: string, value: any) => {
    setUser({
      ...user,
      preferences: {
        ...user.preferences,
        [key]: value,
      },
    });
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'preferences', label: 'Preferences', icon: Monitor },
    { id: 'security', label: 'Security', icon: Shield },
  ];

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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Settings</h1>
            <p className="mt-2 text-muted-foreground">
              Manage your account settings and preferences
            </p>
          </div>
          
          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving'}
            className="inline-flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            {saveStatus === 'saving' ? (
              <>
                <div className="animate-spin h-4 w-4 mr-2 border-2 border-primary-foreground border-t-transparent rounded-full" />
                Saving...
              </>
            ) : saveStatus === 'saved' ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Saved
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </button>
        </div>

        <div className="flex gap-8">
          {/* Sidebar */}
          <div className="w-64 space-y-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="flex-1">
            {activeTab === 'profile' && (
              <motion.div
                variants={cardVariants}
                initial="initial"
                animate="animate"
                className="space-y-6"
              >
                {/* Profile Information */}
                <div className="bg-card border border-border rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-6">Profile Information</h2>
                  
                  <div className="space-y-6">
                    {/* Avatar */}
                    <div className="flex items-center gap-6">
                      <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                        {user.avatar ? (
                          <img src={user.avatar} alt="Avatar" className="h-20 w-20 rounded-full" />
                        ) : (
                          <User className="h-8 w-8 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex gap-3">
                        <button className="inline-flex items-center px-3 py-2 border border-border rounded-md hover:bg-accent">
                          <Upload className="h-4 w-4 mr-2" />
                          Upload Photo
                        </button>
                        {user.avatar && (
                          <button className="inline-flex items-center px-3 py-2 border border-destructive text-destructive rounded-md hover:bg-destructive/10">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Form Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className="block text-sm font-medium mb-2">
                          Full Name
                        </label>
                        <input
                          id="name"
                          type="text"
                          className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                          value={user.name}
                          onChange={(e) => updateUser({ name: e.target.value })}
                        />
                      </div>

                      <div>
                        <label htmlFor="email" className="block text-sm font-medium mb-2">
                          Email Address
                        </label>
                        <input
                          id="email"
                          type="email"
                          className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                          value={user.email}
                          onChange={(e) => updateUser({ email: e.target.value })}
                        />
                      </div>

                      <div>
                        <label htmlFor="timezone" className="block text-sm font-medium mb-2">
                          Timezone
                        </label>
                        <select
                          id="timezone"
                          className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                          value={user.timezone}
                          onChange={(e) => updateUser({ timezone: e.target.value })}
                        >
                          {timezones.map((tz) => (
                            <option key={tz.value} value={tz.value}>
                              {tz.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="language" className="block text-sm font-medium mb-2">
                          Interface Language
                        </label>
                        <select
                          id="language"
                          className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                          value={user.language}
                          onChange={(e) => updateUser({ language: e.target.value })}
                        >
                          {languages.map((lang) => (
                            <option key={lang.value} value={lang.value}>
                              {lang.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Theme Settings */}
                <div className="bg-card border border-border rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-6">Theme</h2>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Monitor className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">System</p>
                          <p className="text-sm text-muted-foreground">Use system theme</p>
                        </div>
                      </div>
                      <input
                        type="radio"
                        name="theme"
                        value="system"
                        checked={user.theme === 'system'}
                        onChange={(e) => updateUser({ theme: e.target.value })}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Sun className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Light</p>
                          <p className="text-sm text-muted-foreground">Light theme</p>
                        </div>
                      </div>
                      <input
                        type="radio"
                        name="theme"
                        value="light"
                        checked={user.theme === 'light'}
                        onChange={(e) => updateUser({ theme: e.target.value })}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Moon className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Dark</p>
                          <p className="text-sm text-muted-foreground">Dark theme</p>
                        </div>
                      </div>
                      <input
                        type="radio"
                        name="theme"
                        value="dark"
                        checked={user.theme === 'dark'}
                        onChange={(e) => updateUser({ theme: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <motion.div
                variants={cardVariants}
                initial="initial"
                animate="animate"
                className="space-y-6"
              >
                {/* Email Notifications */}
                <div className="bg-card border border-border rounded-lg p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <Mail className="h-5 w-5 text-muted-foreground" />
                    <h2 className="text-xl font-semibold">Email Notifications</h2>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Translation Updates</p>
                        <p className="text-sm text-muted-foreground">Get notified when translations are updated</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.notifications.email.translationUpdates}
                        onChange={(e) => updateNotifications('email', 'translationUpdates', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Review Requests</p>
                        <p className="text-sm text-muted-foreground">Get notified when reviews are requested</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.notifications.email.reviewRequests}
                        onChange={(e) => updateNotifications('email', 'reviewRequests', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Project Invites</p>
                        <p className="text-sm text-muted-foreground">Get notified when invited to projects</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.notifications.email.projectInvites}
                        onChange={(e) => updateNotifications('email', 'projectInvites', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Weekly Digest</p>
                        <p className="text-sm text-muted-foreground">Weekly summary of activity</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.notifications.email.weeklyDigest}
                        onChange={(e) => updateNotifications('email', 'weeklyDigest', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                  </div>
                </div>

                {/* Browser Notifications */}
                <div className="bg-card border border-border rounded-lg p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <Bell className="h-5 w-5 text-muted-foreground" />
                    <h2 className="text-xl font-semibold">Browser Notifications</h2>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Translation Updates</p>
                        <p className="text-sm text-muted-foreground">Show browser notifications for updates</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.notifications.browser.translationUpdates}
                        onChange={(e) => updateNotifications('browser', 'translationUpdates', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Review Requests</p>
                        <p className="text-sm text-muted-foreground">Show browser notifications for reviews</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.notifications.browser.reviewRequests}
                        onChange={(e) => updateNotifications('browser', 'reviewRequests', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Project Invites</p>
                        <p className="text-sm text-muted-foreground">Show browser notifications for invites</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.notifications.browser.projectInvites}
                        onChange={(e) => updateNotifications('browser', 'projectInvites', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'preferences' && (
              <motion.div
                variants={cardVariants}
                initial="initial"
                animate="animate"
                className="bg-card border border-border rounded-lg p-6"
              >
                <h2 className="text-xl font-semibold mb-6">Editor Preferences</h2>
                
                <div className="space-y-6">
                  <div>
                    <label htmlFor="defaultLanguage" className="block text-sm font-medium mb-2">
                      Default Language
                    </label>
                    <select
                      id="defaultLanguage"
                      className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                      value={user.preferences.defaultLanguage}
                      onChange={(e) => updatePreferences('defaultLanguage', e.target.value)}
                    >
                      {languages.map((lang) => (
                        <option key={lang.value} value={lang.value}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Show Key Paths</p>
                        <p className="text-sm text-muted-foreground">Display full key paths in the editor</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.preferences.showKeyPaths}
                        onChange={(e) => updatePreferences('showKeyPaths', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Compact View</p>
                        <p className="text-sm text-muted-foreground">Use compact layout for translation tables</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.preferences.compactView}
                        onChange={(e) => updatePreferences('compactView', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Auto Save</p>
                        <p className="text-sm text-muted-foreground">Automatically save changes as you type</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={user.preferences.autoSave}
                        onChange={(e) => updatePreferences('autoSave', e.target.checked)}
                        className="rounded border-border"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'security' && (
              <motion.div
                variants={cardVariants}
                initial="initial"
                animate="animate"
                className="space-y-6"
              >
                {/* Change Password */}
                <div className="bg-card border border-border rounded-lg p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <Key className="h-5 w-5 text-muted-foreground" />
                    <h2 className="text-xl font-semibold">Change Password</h2>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="currentPassword" className="block text-sm font-medium mb-2">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          id="currentPassword"
                          type={showPassword ? 'text' : 'password'}
                          className="w-full px-3 py-2 pr-10 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                          value={passwordForm.current}
                          onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    
                    <div>
                      <label htmlFor="newPassword" className="block text-sm font-medium mb-2">
                        New Password
                      </label>
                      <input
                        id="newPassword"
                        type="password"
                        className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                        value={passwordForm.new}
                        onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })}
                      />
                    </div>
                    
                    <div>
                      <label htmlFor="confirmPassword" className="block text-sm font-medium mb-2">
                        Confirm New Password
                      </label>
                      <input
                        id="confirmPassword"
                        type="password"
                        className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                        value={passwordForm.confirm}
                        onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                      />
                    </div>
                    
                    <button
                      onClick={handlePasswordChange}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                    >
                      Update Password
                    </button>
                  </div>
                </div>

                {/* Account Security */}
                <div className="bg-card border border-border rounded-lg p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <Shield className="h-5 w-5 text-muted-foreground" />
                    <h2 className="text-xl font-semibold">Account Security</h2>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                      <div>
                        <p className="font-medium text-green-900">Account Secure</p>
                        <p className="text-sm text-green-700">Your account is secure and all security features are enabled.</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Two-Factor Authentication</p>
                          <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                        </div>
                        <button className="px-3 py-2 border border-border rounded-md hover:bg-accent">
                          Enable
                        </button>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">Login Sessions</p>
                          <p className="text-sm text-muted-foreground">Manage your active sessions</p>
                        </div>
                        <button className="px-3 py-2 border border-border rounded-md hover:bg-accent">
                          View
                        </button>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">API Keys</p>
                          <p className="text-sm text-muted-foreground">Manage your API access</p>
                        </div>
                        <button className="px-3 py-2 border border-border rounded-md hover:bg-accent">
                          Manage
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}