'use client';

import { useEffect, useState, useCallback } from 'react';
import { Breakpoint } from '@/lib/types/ui';
import { useUIStore } from '@/lib/stores/ui-store';

/**
 * Breakpoint values in pixels
 */
const BREAKPOINT_VALUES = {
  [Breakpoint.SM]: 640,
  [Breakpoint.MD]: 768,
  [Breakpoint.LG]: 1024,
  [Breakpoint.XL]: 1280,
};

/**
 * Device type detection
 */
export type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'large-desktop';

/**
 * Custom hook for responsive breakpoint detection
 * Automatically updates UI store with current breakpoint and mobile status
 * Implements mobile-first design patterns
 *
 * Requirements: 9.2
 */
export function useBreakpoint() {
  const [currentBreakpoint, setCurrentBreakpoint] = useState<Breakpoint>(
    Breakpoint.LG
  );
  const [deviceType, setDeviceType] = useState<DeviceType>('desktop');
  const setBreakpointInStore = useUIStore((state) => state.setBreakpoint);
  const setIsMobile = useUIStore((state) => state.setIsMobile);
  const setToolbarPosition = useUIStore((state) => state.setToolbarPosition);
  const setReducedAnimations = useUIStore(
    (state) => state.setReducedAnimations
  );

  // Detect if device is likely a low-performance device
  const isLowPerformanceDevice = useCallback(() => {
    if (typeof window === 'undefined') return false;

    // Check for hardware concurrency (CPU cores)
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) {
      return true;
    }

    // Check for device memory API
    const deviceMemory = (navigator as unknown as { deviceMemory?: number })
      .deviceMemory;
    if (deviceMemory && deviceMemory < 4) {
      return true;
    }

    // Check for battery API to detect low power mode
    if ('getBattery' in navigator) {
      (
        navigator as unknown as {
          getBattery(): Promise<{ charging: boolean; level: number }>;
        }
      )
        .getBattery()
        .then((battery) => {
          if (battery.charging === false && battery.level < 0.2) {
            return true;
          }
        })
        .catch(() => {
          // Ignore errors
        });
    }

    // Default to false if we can't determine
    return false;
  }, []);

  // Determine breakpoint based on window width
  const determineBreakpoint = useCallback(() => {
    if (typeof window === 'undefined') return;

    const width = window.innerWidth;

    let newBreakpoint: Breakpoint;
    let newDeviceType: DeviceType;

    if (width < BREAKPOINT_VALUES[Breakpoint.SM]) {
      newBreakpoint = Breakpoint.SM;
      newDeviceType = 'mobile';
    } else if (width < BREAKPOINT_VALUES[Breakpoint.MD]) {
      newBreakpoint = Breakpoint.SM;
      newDeviceType = 'mobile';
    } else if (width < BREAKPOINT_VALUES[Breakpoint.LG]) {
      newBreakpoint = Breakpoint.MD;
      newDeviceType = 'tablet';
    } else if (width < BREAKPOINT_VALUES[Breakpoint.XL]) {
      newBreakpoint = Breakpoint.LG;
      newDeviceType = 'desktop';
    } else {
      newBreakpoint = Breakpoint.XL;
      newDeviceType = 'large-desktop';
    }

    // Update local state
    setCurrentBreakpoint(newBreakpoint);
    setDeviceType(newDeviceType);

    // Update store
    setBreakpointInStore(newBreakpoint);

    // Set mobile status (SM and MD are considered mobile)
    const isMobile =
      newBreakpoint === Breakpoint.SM || newBreakpoint === Breakpoint.MD;
    setIsMobile(isMobile);

    // Set toolbar position based on breakpoint
    setToolbarPosition(isMobile ? 'bottom' : 'floating');

    // Set reduced animations for mobile devices
    // This helps with performance on lower-end devices
    if (isMobile) {
      // Check if device is low-end
      const isLowEndDevice = isLowPerformanceDevice();
      setReducedAnimations(isLowEndDevice);
    } else {
      setReducedAnimations(false);
    }
  }, [
    setBreakpointInStore,
    setIsMobile,
    setToolbarPosition,
    setReducedAnimations,
    isLowPerformanceDevice,
  ]);

  // Detect touch capability
  const [hasTouch, setHasTouch] = useState(false);

  useEffect(() => {
    setHasTouch('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  useEffect(() => {
    // Initial determination
    determineBreakpoint();

    // Add resize listener with debounce
    let resizeTimer: NodeJS.Timeout;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        determineBreakpoint();
      }, 100); // 100ms debounce
    };

    window.addEventListener('resize', handleResize);

    // Also listen for orientation changes on mobile
    window.addEventListener('orientationchange', determineBreakpoint);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', determineBreakpoint);
      clearTimeout(resizeTimer);
    };
  }, [determineBreakpoint]);

  // Return current breakpoint and utility functions
  return {
    currentBreakpoint,
    deviceType,
    isMobile: deviceType === 'mobile',
    isTablet: deviceType === 'tablet',
    isDesktop: deviceType === 'desktop' || deviceType === 'large-desktop',
    isLargeDesktop: deviceType === 'large-desktop',
    breakpointValue: BREAKPOINT_VALUES[currentBreakpoint],
    hasTouch,
    isLowPerformanceDevice: isLowPerformanceDevice(),
  };
}
