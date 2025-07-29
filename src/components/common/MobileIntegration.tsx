'use client';

import React, { useEffect, useCallback } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useDevicePerformance } from '@/hooks/useDevicePerformance';
import { applySafeAreaCSSVariables } from '@/lib/utils/safe-area';

import { haptic } from '@/lib/utils/haptic';
import { MobileOptimization } from './MobileOptimization';
import { NotificationType } from '@/lib/types/ui';

// Type definitions for browser APIs
interface NavigatorWithBattery extends Navigator {
  getBattery(): Promise<{
    level: number;
    charging: boolean;
    addEventListener(event: string, handler: () => void): void;
    removeEventListener(event: string, handler: () => void): void;
  }>;
}

interface NavigatorWithConnection extends Navigator {
  connection: {
    effectiveType: string;
    addEventListener(event: string, handler: () => void): void;
    removeEventListener(event: string, handler: () => void): void;
  };
}

interface MobileIntegrationProps {
  children: React.ReactNode;
  enableAdvancedGestures?: boolean;
  enablePerformanceOptimization?: boolean;
  enableHapticFeedback?: boolean;
  enablePullToRefresh?: boolean;
  onPullToRefresh?: () => void;
}

/**
 * MobileIntegration - Comprehensive mobile optimization and integration component
 * Combines all mobile features including gestures, performance optimization, safe areas, and haptic feedback
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5
 */
export function MobileIntegration({
  children,
  enableAdvancedGestures = true,
  enablePerformanceOptimization = true,
  enableHapticFeedback = true,
  enablePullToRefresh = false,
  onPullToRefresh,
}: MobileIntegrationProps) {
  const { isMobile, isTablet, hasTouch } = useBreakpoint();
  const { isLowPerformance } = useDevicePerformance();
  const {
    setReducedAnimations,
    setSafeAreaEnabled,
    setToolbarPosition,
    addNotification,
  } = useUIStore();

  // Initialize mobile optimizations
  useEffect(() => {
    if (!isMobile && !isTablet) return;

    // Apply safe area CSS variables
    applySafeAreaCSSVariables();

    // Configure UI for mobile
    setSafeAreaEnabled(true);
    setToolbarPosition('bottom');

    // Enable performance optimizations for low-end devices
    if (enablePerformanceOptimization && isLowPerformance) {
      setReducedAnimations(true);

      // Notify user about performance mode
      addNotification({
        type: NotificationType.INFO,
        title: 'Performance Mode',
        message: 'Optimized for your device',
        duration: 3000,
      });
    }

    // Provide haptic feedback for initialization
    if (enableHapticFeedback && hasTouch) {
      haptic.light();
    }
  }, [
    isMobile,
    isTablet,
    hasTouch,
    isLowPerformance,
    enablePerformanceOptimization,
    enableHapticFeedback,
    setSafeAreaEnabled,
    setToolbarPosition,
    setReducedAnimations,
    addNotification,
  ]);

  // Handle device orientation changes with haptic feedback
  useEffect(() => {
    if (!isMobile && !isTablet) return;

    const handleOrientationChange = () => {
      // Provide haptic feedback for orientation change
      if (enableHapticFeedback) {
        haptic.light();
      }

      // Force layout recalculation after orientation change
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));

        // Update safe area insets
        applySafeAreaCSSVariables();
      }, 100);
    };

    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, [isMobile, isTablet, enableHapticFeedback]);

  // Advanced gesture setup for mobile devices
  useEffect(() => {
    if (!enableAdvancedGestures || (!isMobile && !isTablet)) return;

    // Prevent default touch behaviors that might interfere with gestures
    const preventDefaultTouch = (e: TouchEvent) => {
      // Allow scrolling on scrollable elements
      const target = e.target as HTMLElement;
      const isScrollable =
        target.closest('[data-scrollable]') ||
        target.closest('.overflow-auto') ||
        target.closest('.overflow-y-auto') ||
        target.closest('.overflow-x-auto');

      if (!isScrollable) {
        e.preventDefault();
      }
    };

    // Add touch event listeners with passive: false to allow preventDefault
    document.addEventListener('touchstart', preventDefaultTouch, {
      passive: false,
    });
    document.addEventListener('touchmove', preventDefaultTouch, {
      passive: false,
    });

    return () => {
      document.removeEventListener('touchstart', preventDefaultTouch);
      document.removeEventListener('touchmove', preventDefaultTouch);
    };
  }, [enableAdvancedGestures, isMobile, isTablet]);

  // Performance monitoring for mobile devices
  useEffect(() => {
    if (!enablePerformanceOptimization || (!isMobile && !isTablet)) return;

    let frameCount = 0;
    let lastTime = performance.now();
    let lowFPSCount = 0;

    const measurePerformance = () => {
      frameCount++;
      const currentTime = performance.now();

      if (currentTime - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        frameCount = 0;
        lastTime = currentTime;

        // Track consistently low FPS
        if (fps < 30) {
          lowFPSCount++;

          // Enable aggressive optimizations after 3 consecutive low FPS measurements
          if (lowFPSCount >= 3) {
            setReducedAnimations(true);

            addNotification({
              type: NotificationType.WARNING,
              title: 'Performance Optimization',
              message: 'Reduced animations for better performance',
              duration: 4000,
            });

            lowFPSCount = 0; // Reset counter
          }
        } else {
          lowFPSCount = 0; // Reset counter on good performance
        }
      }

      requestAnimationFrame(measurePerformance);
    };

    const rafId = requestAnimationFrame(measurePerformance);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [
    enablePerformanceOptimization,
    isMobile,
    isTablet,
    setReducedAnimations,
    addNotification,
  ]);

  // Battery level monitoring for additional optimizations
  useEffect(() => {
    if (!enablePerformanceOptimization || (!isMobile && !isTablet)) return;

    const monitorBattery = async () => {
      if ('getBattery' in navigator) {
        try {
          const battery = await (
            navigator as NavigatorWithBattery
          ).getBattery();

          const handleBatteryChange = () => {
            // Enable power saving mode when battery is low
            if (battery.level < 0.15 && !battery.charging) {
              setReducedAnimations(true);

              addNotification({
                type: NotificationType.INFO,
                title: 'Power Saving Mode',
                message: 'Optimized for low battery',
                duration: 3000,
              });
            }
          };

          battery.addEventListener('levelchange', handleBatteryChange);
          battery.addEventListener('chargingchange', handleBatteryChange);

          return () => {
            battery.removeEventListener('levelchange', handleBatteryChange);
            battery.removeEventListener('chargingchange', handleBatteryChange);
          };
        } catch {
          // Battery API not supported, ignore
        }
      }
    };

    monitorBattery();
  }, [
    enablePerformanceOptimization,
    isMobile,
    isTablet,
    setReducedAnimations,
    addNotification,
  ]);

  // Network-aware optimizations
  useEffect(() => {
    if (!enablePerformanceOptimization || (!isMobile && !isTablet)) return;

    const handleConnectionChange = () => {
      if ('connection' in navigator) {
        const connection = (navigator as NavigatorWithConnection).connection;

        // Reduce quality on slow connections
        if (
          connection.effectiveType === 'slow-2g' ||
          connection.effectiveType === '2g'
        ) {
          setReducedAnimations(true);

          addNotification({
            type: NotificationType.INFO,
            title: 'Network Optimization',
            message: 'Optimized for slow connection',
            duration: 3000,
          });
        }
      }
    };

    if ('connection' in navigator) {
      const connection = (navigator as NavigatorWithConnection).connection;
      connection.addEventListener('change', handleConnectionChange);

      // Initial check
      handleConnectionChange();

      return () => {
        connection.removeEventListener('change', handleConnectionChange);
      };
    }
  }, [
    enablePerformanceOptimization,
    isMobile,
    isTablet,
    setReducedAnimations,
    addNotification,
  ]);

  // Don't render mobile optimizations on desktop
  if (!isMobile && !isTablet) {
    return <>{children}</>;
  }

  return (
    <MobileOptimization
      enableTouchFeedback={enableAdvancedGestures}
      enableHapticFeedback={enableHapticFeedback}
      enablePullToRefresh={enablePullToRefresh}
      {...(onPullToRefresh && { onPullToRefresh })}
    >
      {children}
    </MobileOptimization>
  );
}

/**
 * Hook for mobile-specific functionality
 */
export function useMobileIntegration() {
  const { isMobile, isTablet, hasTouch } = useBreakpoint();
  const { isLowPerformance } = useDevicePerformance();

  const triggerHapticFeedback = useCallback(
    (type: 'light' | 'medium' | 'heavy' = 'light') => {
      if (hasTouch) {
        haptic[type]();
      }
    },
    [hasTouch]
  );

  const isOptimizedForMobile = isMobile || isTablet;
  const shouldReduceAnimations = isLowPerformance && isOptimizedForMobile;

  return {
    isMobile,
    isTablet,
    hasTouch,
    isLowPerformance,
    isOptimizedForMobile,
    shouldReduceAnimations,
    triggerHapticFeedback,
  };
}
