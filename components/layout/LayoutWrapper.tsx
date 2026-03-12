'use client';

import { usePathname } from 'next/navigation';
import AppLayout from './AppLayout';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { ReactQueryProvider } from '@/app/providers/ReactQueryProvider';

const NO_LAYOUT_PATHS = ['/login', '/signup', '/setup'];

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Check if current path should not have layout
  const shouldShowLayout = !NO_LAYOUT_PATHS.includes(pathname || '');

  return (
    <ReactQueryProvider>
      <ThemeProvider>
        {shouldShowLayout ? (
          <AppLayout>{children}</AppLayout>
        ) : (
          children
        )}
      </ThemeProvider>
    </ReactQueryProvider>
  );
}