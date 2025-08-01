'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '@/lib/stores/ui-store';
import { cn } from '@/lib/utils';
import { Breakpoint } from '@/lib/types/ui';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { ToolBar } from './ToolBar';
import { MobileOptimization } from '@/components/common';
import {
  sidebarVariants,
  toolbarVariants,
  fadeVariants,
  durations,
  easings,
} from '@/lib/utils/animations';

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
    <MobileOptimization enableTouchFeedback enableHapticFeedback>
      <motion.div
        className="flex h-screen bg-background text-foreground overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: durations.normal, ease: easings.easeOut }}
      >
        {/* Sidebar */}
        <AnimatePresence mode="wait">
          {isSidebarOpen && (
            <motion.div
              key="sidebar"
              className={cn(
                'border-r border-border bg-card/95 backdrop-blur-sm',
                isMobile && 'fixed inset-y-0 left-0 z-50 shadow-2xl'
              )}
              variants={sidebarVariants}
              initial={isMobile ? 'closed' : false}
              animate="open"
              exit="closed"
              style={{
                width: isMobile ? '320px' : `${sidebarWidth}px`,
              }}
              transition={{
                duration: durations.normal,
                ease: easings.easeInOut,
              }}
            >
              <Sidebar />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile sidebar overlay */}
        <AnimatePresence>
          {isMobile && isSidebarOpen && (
            <motion.div
              className="fixed inset-0 bg-black/50 z-40"
              variants={fadeVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              transition={{ duration: durations.fast }}
              onClick={() => useUIStore.getState().closeSidebar()}
            />
          )}
        </AnimatePresence>

        {/* Main content area */}
        <motion.div
          className="flex flex-col flex-1 min-w-0"
          transition={{
            duration: durations.normal,
            ease: easings.easeInOut,
          }}
        >
          {/* Header */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: durations.normal,
              delay: 0.1,
              ease: easings.easeOut,
            }}
          >
            <Header />
          </motion.div>

          {/* Main content */}
          <motion.main
            className="flex-1 relative overflow-hidden"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: durations.normal,
              delay: 0.2,
              ease: easings.easeOut,
            }}
          >
            {children}
          </motion.main>

          {/* Toolbar - positioned based on screen size and preference */}
          <AnimatePresence>
            {isToolbarVisible && (
              <motion.div
                className={cn(
                  'z-30',
                  toolbarPosition === 'floating' &&
                    !isMobile &&
                    'absolute bottom-4',
                  toolbarPosition === 'bottom' || isMobile
                    ? 'border-t border-border bg-card/95 backdrop-blur-sm'
                    : ''
                )}
                animate={{
                  ...(toolbarPosition === 'floating' && !isMobile
                    ? {
                        left: isSidebarOpen
                          ? `calc(50% + ${sidebarWidth / 2}px)`
                          : '50%',
                        x: '-50%',
                      }
                    : {}),
                }}
                variants={toolbarVariants}
                initial="hidden"
                exit="hidden"
                transition={{
                  duration: durations.normal,
                  delay: 0.3,
                  ease: easings.easeOut,
                }}
              >
                <ToolBar />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </MobileOptimization>
  );
}
