'use client';

import { ThemeModeProvider } from '@/contexts/ThemeContext';
import { ReactNode } from 'react';

interface ClientProvidersProps {
  children: ReactNode;
}

export function ClientProviders({ children }: ClientProvidersProps) {
  return (
    <ThemeModeProvider 
      defaultTheme="system"
      attribute="class"
      storageKey="koto-theme-mode"
    >
      {children}
    </ThemeModeProvider>
  );
}