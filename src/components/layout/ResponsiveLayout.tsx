'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useDevicePerformance } from '@/hooks/useDevicePerformance';
import { useUIStore } from '@/lib/stores/ui-store';
import {
  useSafeAreaInsets,
  applySafeAreaCSSVariables,
} from '@/lib/utils/safe-area';
import { MobileOptimizedMotion } from '@/components/common/MobileOptimizedMotion';
import { cn } from '@/lib/utils';
import {
  sidebarVariants,
  toolbarVariants,
  pageVariants,
  getMotionVariants,
} from '@/lib/utils/animations';

interface ResponsiveLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  toolbar?: React.ReactNode;
  header?: React.ReactNode;
}

/**
 * ResponsiveLayout - Main layout component that adapts to different screen sizes
 * Implements mobile-first design patterns with safe area handling
 *
 * Requirements: 9.2, 9.5
 */
export function ResponsiveLayout({
  children,
  sidebar,
  toolbar,
  header,
}: ResponsiveLayoutProps) {
  const { isMobile, isTablet, hasTouch } = useBreakpoint();
  const { isLowPerformance } = useDevicePerformance();
  const safeAreaInsets = useSafeAreaInsets();

  const {
    isSidebarOpen,
    toolbarPosition,
    isToolbarVisible,
    reducedAnimations,
    closeSidebar,
  } = useUIStore();

  // Apply safe area CSS variables on mount
  useEffect(() => {
    applySafeAreaCSSVariables();
  }, []);

  // Auto-close sidebar on mobile when clicking outside
  useEffect(() => {
    if (isMobile && isSidebarOpen) {
      const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as Element;
        if (
          !target.closest('[data-sidebar]') &&
          !target.closest('[data-sidebar-trigger]')
        ) {
          closeSidebar();
        }
      };

      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isMobile, isSidebarOpen, closeSidebar]);

  // Get appropriate motion variants based on performance
  const sidebarMotionVariants = getMotionVariants(
    sidebarVariants,
    reducedAnimations
  );
  const toolbarMotionVariants = getMotionVariants(
    toolbarVariants,
    reducedAnimations
  );
  const pageMotionVariants = getMotionVariants(pageVariants, reducedAnimations);

  return (
    <div
      className={cn(
        'relative w-full h-screen overflow-hidden bg-background',
        hasTouch && 'touch-manipulation'
      )}
      style={{
        paddingTop: `${safeAreaInsets.top}px`,
      }}
    >
      {/* Header */}
      {header && (
        <MobileOptimizedMotion
          variants={pageMotionVariants}
          initial="initial"
          animate="animate"
          className={cn(
            'relative z-30 bg-background border-b',
            isMobile && 'px-4 py-2',
            !isMobile && 'px-6 py-3'
          )}
          style={{
            paddingLeft: `max(${safeAreaInsets.left}px, ${isMobile ? '1rem' : '1.5rem'})`,
            paddingRight: `max(${safeAreaInsets.right}px, ${isMobile ? '1rem' : '1.5rem'})`,
          }}
        >
          {header}
        </MobileOptimizedMotion>
      )}

      <div className="relative flex h-full">
        {/* Sidebar */}
        <AnimatePresence mode="wait">
          {sidebar && (isSidebarOpen || !isMobile) && (
            <>
              {/* Mobile overlay */}
              {isMobile && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                  onClick={closeSidebar}
                />
              )}

              {/* Sidebar content */}
              <MobileOptimizedMotion
                data-sidebar
                variants={sidebarMotionVariants}
                {...(isMobile && {
                  initial: 'closed',
                  animate: 'open',
                  exit: 'closed',
                })}
                className={cn(
                  'bg-card border-r flex-shrink-0 overflow-hidden',
                  isMobile && 'fixed left-0 top-0 bottom-0 z-50 w-80 shadow-xl',
                  !isMobile && 'relative w-80'
                )}
                style={{
                  paddingTop: isMobile ? `${safeAreaInsets.top}px` : undefined,
                  paddingLeft: `${safeAreaInsets.left}px`,
                }}
              >
                <div className="h-full overflow-y-auto">{sidebar}</div>
              </MobileOptimizedMotion>
            </>
          )}
        </AnimatePresence>

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-w-0 relative">
          {/* Main content */}
          <main
            className={cn(
              'flex-1 relative overflow-hidden',
              (isMobile || isTablet) && toolbarPosition === 'bottom' && 'pb-16'
            )}
            style={{
              paddingRight: `${safeAreaInsets.right}px`,
            }}
          >
            <MobileOptimizedMotion
              variants={pageMotionVariants}
              initial="initial"
              animate="animate"
              className="w-full h-full"
              optimizeOnMobile={true}
              disableOnLowPerformance={isLowPerformance}
            >
              {children}
            </MobileOptimizedMotion>
          </main>

          {/* Toolbar */}
          <AnimatePresence>
            {toolbar && isToolbarVisible && (
              <MobileOptimizedMotion
                variants={toolbarMotionVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className={cn(
                  'bg-card border-t flex-shrink-0 z-20',
                  toolbarPosition === 'bottom' &&
                    (isMobile || isTablet) &&
                    'fixed bottom-0 left-0 right-0 shadow-lg',
                  toolbarPosition === 'floating' &&
                    'absolute bottom-4 left-1/2 transform -translate-x-1/2 rounded-lg shadow-lg border',
                  toolbarPosition === 'top' && 'border-b border-t-0'
                )}
                style={{
                  paddingBottom:
                    toolbarPosition === 'bottom'
                      ? `${safeAreaInsets.bottom}px`
                      : undefined,
                  paddingLeft: `${safeAreaInsets.left}px`,
                  paddingRight: `${safeAreaInsets.right}px`,
                }}
              >
                {toolbar}
              </MobileOptimizedMotion>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile-specific elements */}
      {(isMobile || isTablet) && (
        <>
          {/* Pull-to-refresh indicator */}
          <div
            className="absolute top-0 left-0 right-0 h-1 bg-primary/20 transform -translate-y-full transition-transform duration-200"
            id="pull-to-refresh-indicator"
          />

          {/* Scroll position indicator for long content */}
          <div
            className="fixed right-2 top-1/2 transform -translate-y-1/2 w-1 h-20 bg-muted rounded-full opacity-0 transition-opacity duration-200"
            id="scroll-indicator"
          />
        </>
      )}
    </div>
  );
}
