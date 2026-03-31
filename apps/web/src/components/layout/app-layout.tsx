'use client';

import { useEffect } from 'react';
import { useLayoutStore } from '@/stores/layout.store';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { Breadcrumbs } from './breadcrumbs';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { sidebarCollapsed } = useLayoutStore();

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      const store = useLayoutStore.getState();
      
      if (width < 768) {
        if (store.sidebarCollapsed) {
          store.setSidebarCollapsed(false);
        }
      } else if (width >= 768 && width < 1024) {
        if (!store.sidebarCollapsed && store.sidebarOpen) {
        } else if (!store.sidebarCollapsed) {
        }
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar />
      
      <div
        className={cn(
          'min-h-screen transition-all duration-300 ease-in-out',
          'ml-0',
          'lg:ml-[70px]',
          !sidebarCollapsed && 'lg:ml-[280px]'
        )}
      >
        <Header />
        
        <main className="p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            <Breadcrumbs />
            <div className="mt-4 md:mt-6">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
