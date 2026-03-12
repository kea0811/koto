'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';

// Theme types
export type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  // Current theme preference (what the user selected)
  theme: Theme;
  // Resolved theme (actual theme being used - light or dark)
  resolvedTheme: 'light' | 'dark';
  // Function to update the theme
  setTheme: (theme: Theme) => void;
  // System preference
  systemTheme: 'light' | 'dark';
}

// Create the context with default values
const ThemeModeContext = createContext<ThemeContextType | undefined>(undefined);

// Storage key for localStorage
const THEME_STORAGE_KEY = 'koto-theme-mode';

// Get initial theme from localStorage or default to system
const getInitialTheme = (): Theme => {
  // This will only run on the client
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        return stored;
      }
    } catch (e) {
      console.error('Failed to load theme from localStorage:', e);
    }
  }
  return 'system';
};

// Get system preference
const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window === 'undefined') return 'light';
  
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

// Apply theme to document
const applyTheme = (theme: 'light' | 'dark') => {
  const root = document.documentElement;
  
  // Remove both classes first
  root.classList.remove('light', 'dark');
  
  // Add the appropriate class
  root.classList.add(theme);
  
  // Also set a data attribute for additional styling if needed
  root.setAttribute('data-theme', theme);
};

interface ThemeProviderProps {
  children: React.ReactNode;
  // Optional forced theme for testing or specific pages
  forcedTheme?: Theme;
  // Optional attribute to use instead of class
  attribute?: 'class' | 'data-theme';
  // Default theme if no saved preference
  defaultTheme?: Theme;
  // Disable system theme detection
  disableSystemTheme?: boolean;
  // Storage key to use (defaults to 'koto-theme-mode')
  storageKey?: string;
}

export function ThemeModeProvider({
  children,
  forcedTheme,
  attribute = 'class',
  defaultTheme = 'system',
  disableSystemTheme = false,
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  // Initialize state with a value that prevents hydration mismatch
  const [mounted, setMounted] = useState(false);
  const [theme, setThemeState] = useState<Theme>(defaultTheme);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>('light');

  // Resolve the actual theme to use
  const resolvedTheme = useMemo((): 'light' | 'dark' => {
    if (forcedTheme === 'light' || forcedTheme === 'dark') {
      return forcedTheme;
    }
    
    if (theme === 'system' && !disableSystemTheme) {
      return systemTheme;
    }
    
    if (theme === 'light' || theme === 'dark') {
      return theme;
    }
    
    return 'light'; // Fallback
  }, [theme, systemTheme, forcedTheme, disableSystemTheme]);

  // Set theme and save to localStorage
  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
    
    // Save to localStorage
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, newTheme);
      } catch (e) {
        console.error('Failed to save theme to localStorage:', e);
      }
    }
  }, [storageKey]);

  // Initialize on mount to avoid hydration mismatch
  useEffect(() => {
    const savedTheme = getInitialTheme();
    const currentSystemTheme = getSystemTheme();
    
    setThemeState(savedTheme);
    setSystemTheme(currentSystemTheme);
    setMounted(true);

    // Apply initial theme immediately
    const initialResolvedTheme = savedTheme === 'system' ? currentSystemTheme : savedTheme;
    applyTheme(initialResolvedTheme === 'dark' ? 'dark' : 'light');
  }, []);

  // Listen for system theme changes
  useEffect(() => {
    if (disableSystemTheme) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };

    // Use addEventListener for better browser support
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
    } else {
      // Fallback for older browsers
      mediaQuery.addListener(handleChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleChange);
      } else {
        mediaQuery.removeListener(handleChange);
      }
    };
  }, [disableSystemTheme]);

  // Apply theme changes
  useEffect(() => {
    if (!mounted) return;
    
    applyTheme(resolvedTheme);
  }, [resolvedTheme, mounted]);

  // Provide a loading state context for the first render
  // This prevents hydration mismatches
  const contextValue = useMemo<ThemeContextType>(() => ({
    theme: mounted ? theme : defaultTheme,
    resolvedTheme: mounted ? resolvedTheme : 'light',
    setTheme,
    systemTheme,
  }), [theme, resolvedTheme, setTheme, systemTheme, mounted, defaultTheme]);

  return (
    <ThemeModeContext.Provider value={contextValue}>
      {children}
    </ThemeModeContext.Provider>
  );
}

// Custom hook to use theme mode context
export function useThemeMode() {
  const context = useContext(ThemeModeContext);
  
  if (context === undefined) {
    throw new Error('useThemeMode must be used within a ThemeModeProvider');
  }
  
  return context;
}

// Utility hook to check if we're in dark mode
export function useIsDarkMode(): boolean {
  const { resolvedTheme } = useThemeMode();
  return resolvedTheme === 'dark';
}

// Utility hook for mounted state (useful for preventing hydration issues)
export function useThemeMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
  return mounted;
}