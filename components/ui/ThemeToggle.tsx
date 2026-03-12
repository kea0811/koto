'use client';

import { useThemeMode, useThemeMounted } from '@/contexts/ThemeContext';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface ThemeToggleProps {
  // Show as a dropdown menu
  showDropdown?: boolean;
  // Custom class names
  className?: string;
  // Icon size
  iconSize?: number;
  // Show label
  showLabel?: boolean;
}

export function ThemeToggle({ 
  showDropdown = false, 
  className = '', 
  iconSize = 20,
  showLabel = false 
}: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useThemeMode();
  const mounted = useThemeMounted();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!showDropdown) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className={`inline-flex items-center justify-center p-2 rounded-lg ${className}`}>
        <div className="w-5 h-5" />
      </div>
    );
  }

  const Icon = resolvedTheme === 'dark' ? Moon : Sun;

  const themes = [
    { value: 'system' as const, label: 'System', icon: Monitor },
    { value: 'light' as const, label: 'Light', icon: Sun },
    { value: 'dark' as const, label: 'Dark', icon: Moon },
  ];

  const handleToggle = () => {
    if (showDropdown) {
      setIsOpen(!isOpen);
    } else {
      // Simple toggle between light and dark
      setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        className={`
          inline-flex items-center justify-center gap-2 p-2 rounded-lg 
          transition-colors duration-200
          hover:bg-gray-100 dark:hover:bg-gray-800
          focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
          dark:focus:ring-offset-gray-900
          ${className}
        `}
        aria-label={`Current theme: ${theme}. Click to ${showDropdown ? 'open theme menu' : 'toggle theme'}`}
      >
        <Icon className="w-5 h-5 text-gray-700 dark:text-gray-300" style={{ width: iconSize, height: iconSize }} />
        {showLabel && (
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {theme === 'system' ? 'System' : theme === 'light' ? 'Light' : 'Dark'}
          </span>
        )}
      </button>

      {showDropdown && isOpen && (
        <div className="absolute right-0 mt-2 w-48 rounded-lg shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 z-50">
          <div className="py-1" role="menu" aria-orientation="vertical">
            {themes.map(({ value, label, icon: ItemIcon }) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setTheme(value);
                  setIsOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-2 text-sm
                  hover:bg-gray-100 dark:hover:bg-gray-700
                  transition-colors duration-150
                  ${theme === value 
                    ? 'text-gray-900 dark:text-white font-medium bg-gray-50 dark:bg-gray-700/50' 
                    : 'text-gray-700 dark:text-gray-300'
                  }
                `}
                role="menuitem"
              >
                <ItemIcon className="w-4 h-4" />
                <span>{label}</span>
                {theme === value && (
                  <svg
                    className="ml-auto w-4 h-4 text-gray-900 dark:text-white"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}