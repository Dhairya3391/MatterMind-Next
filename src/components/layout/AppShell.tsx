'use client';

import React, { useEffect } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';
import { cn } from '@/lib/utils';
import { Breakpoint } from '@/lib/types/ui';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { ToolBar } from './ToolBar';

interface AppShellProps {
  children: React.ReactNode;
}

/**
 * AppShell - Main layout wrapper with responsive design
 * Manages the overall layout structure and responsive behavior
 */
export function AppShell({ children }: AppShellProps) {
  const {
    isSidebarOpen,
    sidebarWidth,
    isToolbarVisible,
    toolbarPosition,
    isMobile,
    setBreakpoint,
    setIsMobile,
  } = useUIStore();

  // Handle responsive breakpoints
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;

      if (width < 640) {
        setBreakpoint(Breakpoint.SM);
        setIsMobile(true);
      } else if (width < 768) {
        setBreakpoint(Breakpoint.MD);
        setIsMobile(true);
      } else if (width < 1024) {
        setBreakpoint(Breakpoint.LG);
        setIsMobile(false);
      } else {
        setBreakpoint(Breakpoint.XL);
        setIsMobile(false);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setBreakpoint, setIsMobile]);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <div
        className={cn(
          'transition-all duration-300 ease-in-out border-r border-border bg-card',
          isSidebarOpen && !isMobile ? 'flex-shrink-0' : 'w-0',
          isMobile && isSidebarOpen && 'fixed inset-y-0 left-0 z-50 shadow-lg'
        )}
        style={{
          width:
            isSidebarOpen && !isMobile
              ? `${sidebarWidth}px`
              : isMobile && isSidebarOpen
                ? '320px'
                : '0px',
        }}
      >
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {isMobile && isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => useUIStore.getState().closeSidebar()}
        />
      )}

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <Header />

        {/* Main content */}
        <main className="flex-1 relative overflow-hidden">{children}</main>

        {/* Toolbar - positioned based on screen size and preference */}
        {isToolbarVisible && (
          <div
            className={cn(
              'z-30',
              toolbarPosition === 'floating' &&
                !isMobile &&
                'absolute bottom-4 left-1/2 transform -translate-x-1/2',
              toolbarPosition === 'bottom' || isMobile
                ? 'border-t border-border bg-card'
                : ''
            )}
          >
            <ToolBar />
          </div>
        )}
      </div>
    </div>
  );
}
