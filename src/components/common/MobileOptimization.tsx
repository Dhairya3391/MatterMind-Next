'use client';

import React, { useEffect, useCallback } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useDevicePerformance } from '@/hooks/useDevicePerformance';
import {
  useSafeAreaInsets,
  applySafeAreaCSSVariables,
} from '@/lib/utils/safe-area';
import { haptic } from '@/lib/utils/haptic';
import { TouchFeedback } from './TouchFeedback';

interface MobileOptimizationProps {
  children: React.ReactNode;
  enableTouchFeedback?: boolean;
  enableHapticFeedback?: boolean;
  enablePullToRefresh?: boolean;
  onPullToRefresh?: () => void;
}

/**
 * MobileOptimization - Comprehensive mobile optimization wrapper
 * Handles device detection, performance optimization, safe areas, and mobile-specific features
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5
 */
export function MobileOptimization({
  children,
  enableTouchFeedback = true,
  enableHapticFeedback = true,
  enablePullToRefresh = false,
  onPullToRefresh,
}: MobileOptimizationProps) {
  const { isMobile, isTablet, hasTouch } = useBreakpoint();
  const { capabilities, isLowPerformance } = useDevicePerformance();
  const safeAreaInsets = useSafeAreaInsets();
  const { setReducedAnimations, setSafeAreaEnabled } = useUIStore();

  // Apply safe area CSS variables on mount
  useEffect(() => {
    applySafeAreaCSSVariables();
  }, []);

  // Update UI store with device capabilities
  useEffect(() => {
    setSafeAreaEnabled(isMobile || isTablet);

    // Enable reduced animations for low-performance devices
    if (isLowPerformance) {
      setReducedAnimations(true);
    }
  }, [
    isMobile,
    isTablet,
    isLowPerformance,
    setSafeAreaEnabled,
    setReducedAnimations,
  ]);

  // Handle viewport meta tag for mobile
  useEffect(() => {
    if (typeof document === 'undefined') return;

    let viewportMeta = document.querySelector('meta[name="viewport"]');

    if (!viewportMeta) {
      viewportMeta = document.createElement('meta');
      viewportMeta.setAttribute('name', 'viewport');
      document.head.appendChild(viewportMeta);
    }

    // Set appropriate viewport settings for mobile
    if (isMobile || isTablet) {
      viewportMeta.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, viewport-fit=cover'
      );
    } else {
      viewportMeta.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0'
      );
    }
  }, [isMobile, isTablet]);

  // Handle iOS-specific optimizations
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;

    if (isIOS) {
      // Prevent elastic scrolling
      document.body.style.overscrollBehavior = 'none';

      // Add iOS class for styling
      document.documentElement.classList.add('ios-device');

      // Handle iOS keyboard issues
      const handleFocusIn = () => {
        // Scroll to focused element after keyboard appears
        setTimeout(() => {
          const activeElement = document.activeElement as HTMLElement;
          if (activeElement && activeElement.scrollIntoView) {
            activeElement.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            });
          }
        }, 300);
      };

      document.addEventListener('focusin', handleFocusIn);

      return () => {
        document.body.style.overscrollBehavior = '';
        document.documentElement.classList.remove('ios-device');
        document.removeEventListener('focusin', handleFocusIn);
      };
    }
  }, []);

  // Handle Android-specific optimizations
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isAndroid = /Android/.test(navigator.userAgent);

    if (isAndroid) {
      // Add Android class for styling
      document.documentElement.classList.add('android-device');

      // Handle Android keyboard resize issues
      const handleResize = () => {
        // Force viewport height recalculation
        const vh = window.innerHeight * 0.01;
        document.documentElement.style.setProperty('--vh', `${vh}px`);
      };

      window.addEventListener('resize', handleResize);
      handleResize(); // Initial call

      return () => {
        document.documentElement.classList.remove('android-device');
        window.removeEventListener('resize', handleResize);
      };
    }
  }, []);

  // Pull-to-refresh functionality
  const handlePullToRefresh = useCallback(() => {
    if (!enablePullToRefresh || !onPullToRefresh) return;

    let startY = 0;
    let currentY = 0;
    let isPulling = false;
    let pullDistance = 0;
    const threshold = 80;

    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        startY = e.touches[0].clientY;
        isPulling = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isPulling) return;

      currentY = e.touches[0].clientY;
      pullDistance = currentY - startY;

      if (pullDistance > 0 && pullDistance < threshold * 2) {
        e.preventDefault();

        // Visual feedback
        const pullIndicator = document.querySelector('.pull-to-refresh');
        if (pullIndicator) {
          const progress = Math.min(pullDistance / threshold, 1);
          (pullIndicator as HTMLElement).style.transform =
            `translateX(-50%) translateY(${pullDistance * 0.5}px) scale(${progress})`;

          if (pullDistance > threshold) {
            pullIndicator.classList.add('active');
            if (enableHapticFeedback) {
              haptic.medium();
            }
          } else {
            pullIndicator.classList.remove('active');
          }
        }
      }
    };

    const handleTouchEnd = () => {
      if (!isPulling) return;

      isPulling = false;

      const pullIndicator = document.querySelector('.pull-to-refresh');
      if (pullIndicator) {
        (pullIndicator as HTMLElement).style.transform = 'translateX(-50%)';
        pullIndicator.classList.remove('active');
      }

      if (pullDistance > threshold) {
        onPullToRefresh();
        if (enableHapticFeedback) {
          haptic.success();
        }
      }

      pullDistance = 0;
    };

    document.addEventListener('touchstart', handleTouchStart, {
      passive: false,
    });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [enablePullToRefresh, onPullToRefresh, enableHapticFeedback]);

  useEffect(() => {
    if (isMobile && enablePullToRefresh) {
      return handlePullToRefresh();
    }
  }, [isMobile, handlePullToRefresh, enablePullToRefresh]);

  // Handle device orientation changes
  useEffect(() => {
    if (!isMobile && !isTablet) return;

    const handleOrientationChange = () => {
      // Force layout recalculation after orientation change
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 100);

      // Provide haptic feedback for orientation change
      if (enableHapticFeedback) {
        haptic.light();
      }
    };

    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, [isMobile, isTablet, enableHapticFeedback]);

  // Performance monitoring for mobile devices
  useEffect(() => {
    if (!isMobile && !isTablet) return;

    let frameCount = 0;
    let lastTime = performance.now();
    let fps = 60;

    const measureFPS = () => {
      frameCount++;
      const currentTime = performance.now();

      if (currentTime - lastTime >= 1000) {
        fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        frameCount = 0;
        lastTime = currentTime;

        // Enable reduced animations if FPS is consistently low
        if (fps < 30) {
          setReducedAnimations(true);
        }
      }

      requestAnimationFrame(measureFPS);
    };

    const rafId = requestAnimationFrame(measureFPS);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isMobile, isTablet, setReducedAnimations]);

  // Apply mobile-specific CSS classes
  useEffect(() => {
    const classes: string[] = [];

    if (isMobile) classes.push('mobile-device');
    if (isTablet) classes.push('tablet-device');
    if (hasTouch) classes.push('touch-device');
    if (isLowPerformance) classes.push('low-performance-device');
    if (capabilities.performanceTier === 'low')
      classes.push('reduced-animations');

    classes.forEach((className) => {
      document.documentElement.classList.add(className);
    });

    return () => {
      classes.forEach((className) => {
        document.documentElement.classList.remove(className);
      });
    };
  }, [
    isMobile,
    isTablet,
    hasTouch,
    isLowPerformance,
    capabilities.performanceTier,
  ]);

  return (
    <>
      {/* Pull-to-refresh indicator */}
      {enablePullToRefresh && isMobile && (
        <div className="pull-to-refresh">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
            <path d="M3 21v-5h5" />
          </svg>
        </div>
      )}

      {/* Touch feedback overlay */}
      {enableTouchFeedback && hasTouch && (
        <TouchFeedback
          enabled={!isLowPerformance}
          duration={isLowPerformance ? 200 : 500}
        />
      )}

      {/* Main content with safe area handling */}
      <div
        className="mobile-optimized-content"
        style={{
          paddingTop: isMobile ? safeAreaInsets.top : 0,
          paddingBottom: isMobile ? safeAreaInsets.bottom : 0,
          paddingLeft: isMobile ? safeAreaInsets.left : 0,
          paddingRight: isMobile ? safeAreaInsets.right : 0,
        }}
      >
        {children}
      </div>

      {/* Performance warning for low-end devices */}
      {isLowPerformance && (isMobile || isTablet) && (
        <div className="fixed bottom-4 left-4 right-4 bg-yellow-500/10 backdrop-blur-sm rounded-lg p-3 text-sm text-yellow-600 border border-yellow-500/20 z-50">
          <div className="flex items-center gap-2">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="m12 17 .01 0" />
            </svg>
            <span>Performance mode enabled for better experience</span>
          </div>
        </div>
      )}
    </>
  );
}
