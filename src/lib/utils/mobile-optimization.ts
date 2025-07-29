/**
 * Mobile optimization utilities
 * Provides comprehensive mobile device detection, performance optimization, and responsive design helpers
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5
 */

'use client';

import { useEffect, useState } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';
import { haptic } from './haptic';

/**
 * Mobile device detection utilities
 */
export interface MobileDeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  hasTouch: boolean;
  hasHover: boolean;
  supportsHaptic: boolean;
  devicePixelRatio: number;
  screenSize: {
    width: number;
    height: number;
  };
  orientation: 'portrait' | 'landscape';
  connectionType: string | null;
  isLowBandwidth: boolean;
}

/**
 * Performance optimization settings
 */
export interface PerformanceSettings {
  reduceAnimations: boolean;
  reduceParticles: boolean;
  reduceShadows: boolean;
  reduceBlur: boolean;
  limitFrameRate: boolean;
  enableGPUAcceleration: boolean;
  maxObjects: number;
  renderQuality: 'low' | 'medium' | 'high';
}

/**
 * Touch gesture configuration
 */
export interface TouchGestureConfig {
  tapThreshold: number;
  longPressDelay: number;
  doubleTapDelay: number;
  swipeThreshold: number;
  pinchThreshold: number;
  enableHapticFeedback: boolean;
  enableVisualFeedback: boolean;
}

/**
 * Responsive breakpoint utilities
 */
export const MOBILE_BREAKPOINTS = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

/**
 * Default touch gesture configuration
 */
export const DEFAULT_TOUCH_CONFIG: TouchGestureConfig = {
  tapThreshold: 10,
  longPressDelay: 500,
  doubleTapDelay: 300,
  swipeThreshold: 50,
  pinchThreshold: 10,
  enableHapticFeedback: true,
  enableVisualFeedback: true,
};

/**
 * Detect mobile device information
 */
export function detectMobileDevice(): MobileDeviceInfo {
  if (typeof window === 'undefined') {
    return {
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isIOS: false,
      isAndroid: false,
      hasTouch: false,
      hasHover: true,
      supportsHaptic: false,
      devicePixelRatio: 1,
      screenSize: { width: 1920, height: 1080 },
      orientation: 'landscape',
      connectionType: null,
      isLowBandwidth: false,
    };
  }

  const userAgent = navigator.userAgent;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const hasHover = window.matchMedia('(hover: hover)').matches;

  // Device type detection
  const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !('MSStream' in window);
  const isAndroid = /Android/.test(userAgent);
  const isMobile =
    /Mobi|Android/i.test(userAgent) ||
    window.innerWidth < MOBILE_BREAKPOINTS.md;
  const isTablet =
    hasTouch &&
    !isMobile &&
    (/iPad/.test(userAgent) ||
      (window.innerWidth >= MOBILE_BREAKPOINTS.md &&
        window.innerWidth < MOBILE_BREAKPOINTS.lg));
  const isDesktop = !isMobile && !isTablet;

  // Screen information
  const screenSize = {
    width: window.innerWidth,
    height: window.innerHeight,
  };

  const orientation =
    screenSize.width > screenSize.height ? 'landscape' : 'portrait';
  const devicePixelRatio = window.devicePixelRatio || 1;

  // Connection information
  let connectionType: string | null = null;
  let isLowBandwidth = false;

  if ('connection' in navigator) {
    const connection = (
      navigator as unknown as {
        connection?: { effectiveType?: string; type?: string };
      }
    ).connection;
    connectionType = connection?.effectiveType || connection?.type || null;
    isLowBandwidth = ['slow-2g', '2g', '3g'].includes(connectionType || '');
  }

  // Haptic support detection
  const supportsHaptic = 'vibrate' in navigator || isIOS;

  return {
    isMobile,
    isTablet,
    isDesktop,
    isIOS,
    isAndroid,
    hasTouch,
    hasHover,
    supportsHaptic,
    devicePixelRatio,
    screenSize,
    orientation,
    connectionType,
    isLowBandwidth,
  };
}

/**
 * Get performance settings based on device capabilities
 */
export function getPerformanceSettings(
  deviceInfo: MobileDeviceInfo
): PerformanceSettings {
  const isLowEnd =
    deviceInfo.isMobile &&
    (deviceInfo.isLowBandwidth ||
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) ||
      ((navigator as unknown as { deviceMemory?: number }).deviceMemory &&
        (navigator as unknown as { deviceMemory?: number }).deviceMemory! < 4));

  const isMediumEnd = deviceInfo.isTablet || (deviceInfo.isMobile && !isLowEnd);

  if (isLowEnd) {
    return {
      reduceAnimations: true,
      reduceParticles: true,
      reduceShadows: true,
      reduceBlur: true,
      limitFrameRate: true,
      enableGPUAcceleration: false,
      maxObjects: 50,
      renderQuality: 'low',
    };
  }

  if (isMediumEnd) {
    return {
      reduceAnimations: false,
      reduceParticles: true,
      reduceShadows: false,
      reduceBlur: false,
      limitFrameRate: false,
      enableGPUAcceleration: true,
      maxObjects: 200,
      renderQuality: 'medium',
    };
  }

  // High-end desktop
  return {
    reduceAnimations: false,
    reduceParticles: false,
    reduceShadows: false,
    reduceBlur: false,
    limitFrameRate: false,
    enableGPUAcceleration: true,
    maxObjects: 1000,
    renderQuality: 'high',
  };
}

/**
 * Apply mobile-specific CSS optimizations
 */
export function applyMobileOptimizations(deviceInfo: MobileDeviceInfo): void {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;
  const body = document.body;

  // Add device-specific classes
  if (deviceInfo.isMobile) root.classList.add('mobile-device');
  if (deviceInfo.isTablet) root.classList.add('tablet-device');
  if (deviceInfo.isIOS) root.classList.add('ios-device');
  if (deviceInfo.isAndroid) root.classList.add('android-device');
  if (deviceInfo.hasTouch) root.classList.add('touch-device');
  if (!deviceInfo.hasHover) root.classList.add('no-hover');

  // iOS-specific optimizations
  if (deviceInfo.isIOS) {
    // Prevent elastic scrolling
    body.style.overscrollBehavior = 'none';

    // Fix iOS input zoom
    const viewport = document.querySelector('meta[name="viewport"]');
    if (viewport) {
      viewport.setAttribute(
        'content',
        'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
      );
    }

    // Handle iOS keyboard
    const handleFocusIn = () => {
      setTimeout(() => {
        const activeElement = document.activeElement as HTMLElement;
        if (activeElement && activeElement.scrollIntoView) {
          activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 300);
    };

    document.addEventListener('focusin', handleFocusIn);
  }

  // Android-specific optimizations
  if (deviceInfo.isAndroid) {
    // Handle Android keyboard resize
    const handleResize = () => {
      const vh = window.innerHeight * 0.01;
      root.style.setProperty('--vh', `${vh}px`);
    };

    window.addEventListener('resize', handleResize);
    handleResize();
  }

  // Touch-specific optimizations
  if (deviceInfo.hasTouch) {
    // Disable text selection on touch interfaces for better UX
    root.style.setProperty('-webkit-touch-callout', 'none');
    root.style.setProperty('-webkit-user-select', 'none');
    root.style.userSelect = 'none';

    // Enable hardware acceleration for smoother scrolling
    body.style.setProperty('-webkit-overflow-scrolling', 'touch');
  }

  // High DPI optimizations
  if (deviceInfo.devicePixelRatio > 1) {
    root.classList.add('high-dpi');

    // Optimize for high DPI displays
    root.style.setProperty(
      '--device-pixel-ratio',
      deviceInfo.devicePixelRatio.toString()
    );
  }
}

/**
 * Handle orientation changes with optimizations
 */
export function handleOrientationChange(callback?: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleChange = () => {
    // Force layout recalculation
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));

      // Update viewport height for mobile browsers
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);

      // Trigger haptic feedback
      haptic.light();

      // Call custom callback
      callback?.();
    }, 100);
  };

  window.addEventListener('orientationchange', handleChange);
  window.addEventListener('resize', handleChange);

  return () => {
    window.removeEventListener('orientationchange', handleChange);
    window.removeEventListener('resize', handleChange);
  };
}

/**
 * Optimize touch events for better performance
 */
export function optimizeTouchEvents(): () => void {
  if (typeof document === 'undefined') return () => {};

  const options = { passive: false };

  const preventDefaultTouch = (e: TouchEvent) => {
    // Allow scrolling on scrollable elements
    const target = e.target as HTMLElement;
    const isScrollable =
      target.closest('[data-scrollable]') ||
      target.closest('.overflow-auto') ||
      target.closest('.overflow-y-auto') ||
      target.closest('.overflow-x-auto');

    if (!isScrollable && e.touches.length === 1) {
      e.preventDefault();
    }
  };

  document.addEventListener('touchstart', preventDefaultTouch, options);
  document.addEventListener('touchmove', preventDefaultTouch, options);

  return () => {
    document.removeEventListener('touchstart', preventDefaultTouch);
    document.removeEventListener('touchmove', preventDefaultTouch);
  };
}

/**
 * Monitor device performance and adjust settings
 */
export function monitorPerformance(
  onPerformanceChange: (settings: PerformanceSettings) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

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
          const deviceInfo = detectMobileDevice();
          const settings = getPerformanceSettings(deviceInfo);
          settings.reduceAnimations = true;
          settings.limitFrameRate = true;
          settings.maxObjects = Math.min(settings.maxObjects, 25);

          onPerformanceChange(settings);
          lowFPSCount = 0;
        }
      } else {
        lowFPSCount = 0;
      }
    }

    requestAnimationFrame(measurePerformance);
  };

  const rafId = requestAnimationFrame(measurePerformance);

  return () => {
    cancelAnimationFrame(rafId);
  };
}

/**
 * Battery-aware optimizations
 */
export function monitorBattery(
  onBatteryChange: (isLowBattery: boolean) => void
): () => void {
  if (typeof navigator === 'undefined' || !('getBattery' in navigator)) {
    return () => {};
  }

  const setupBatteryMonitoring = async () => {
    try {
      const battery = await (
        navigator as unknown as {
          getBattery(): Promise<{
            level: number;
            charging: boolean;
            addEventListener: (event: string, handler: () => void) => void;
            removeEventListener: (event: string, handler: () => void) => void;
          }>;
        }
      ).getBattery();

      const handleBatteryChange = () => {
        const isLowBattery = battery.level < 0.15 && !battery.charging;
        onBatteryChange(isLowBattery);
      };

      battery.addEventListener('levelchange', handleBatteryChange);
      battery.addEventListener('chargingchange', handleBatteryChange);

      // Initial check
      handleBatteryChange();

      return () => {
        battery.removeEventListener('levelchange', handleBatteryChange);
        battery.removeEventListener('chargingchange', handleBatteryChange);
      };
    } catch (error) {
      console.warn('Battery API not supported:', error);
      return () => {};
    }
  };

  let cleanup: (() => void) | undefined;
  setupBatteryMonitoring().then((cleanupFn) => {
    cleanup = cleanupFn;
  });

  return () => {
    cleanup?.();
  };
}

/**
 * Network-aware optimizations
 */
export function monitorNetwork(
  onNetworkChange: (isSlowConnection: boolean) => void
): () => void {
  if (typeof navigator === 'undefined' || !('connection' in navigator)) {
    return () => {};
  }

  const connection = (
    navigator as unknown as {
      connection?: {
        effectiveType?: string;
        type?: string;
        addEventListener: (event: string, handler: () => void) => void;
        removeEventListener: (event: string, handler: () => void) => void;
      };
    }
  ).connection;

  if (!connection) {
    return () => {};
  }

  const handleConnectionChange = () => {
    const isSlowConnection = ['slow-2g', '2g', '3g'].includes(
      connection.effectiveType || connection.type || ''
    );
    onNetworkChange(isSlowConnection);
  };

  connection.addEventListener('change', handleConnectionChange);

  // Initial check
  handleConnectionChange();

  return () => {
    connection.removeEventListener('change', handleConnectionChange);
  };
}

/**
 * Hook for comprehensive mobile optimization
 */
export function useMobileOptimization() {
  const [deviceInfo, setDeviceInfo] = useState<MobileDeviceInfo>(() =>
    detectMobileDevice()
  );
  const [performanceSettings, setPerformanceSettings] =
    useState<PerformanceSettings>(() => getPerformanceSettings(deviceInfo));

  const { setReducedAnimations, setIsMobile, setSafeAreaEnabled } =
    useUIStore();

  // Update device info on resize/orientation change
  useEffect(() => {
    const updateDeviceInfo = () => {
      const newDeviceInfo = detectMobileDevice();
      setDeviceInfo(newDeviceInfo);

      const newSettings = getPerformanceSettings(newDeviceInfo);
      setPerformanceSettings(newSettings);

      // Update UI store
      setIsMobile(newDeviceInfo.isMobile);
      setSafeAreaEnabled(newDeviceInfo.isMobile || newDeviceInfo.isTablet);
      setReducedAnimations(newSettings.reduceAnimations);
    };

    const cleanup = handleOrientationChange(updateDeviceInfo);
    return cleanup;
  }, [setReducedAnimations, setIsMobile, setSafeAreaEnabled]);

  // Apply mobile optimizations
  useEffect(() => {
    applyMobileOptimizations(deviceInfo);

    const cleanupTouch = optimizeTouchEvents();

    const cleanupPerformance = monitorPerformance((settings) => {
      setPerformanceSettings(settings);
      setReducedAnimations(settings.reduceAnimations);
    });

    const cleanupBattery = monitorBattery((isLowBattery) => {
      if (isLowBattery) {
        setReducedAnimations(true);
      }
    });

    const cleanupNetwork = monitorNetwork((isSlowConnection) => {
      if (isSlowConnection) {
        setReducedAnimations(true);
      }
    });

    return () => {
      cleanupTouch();
      cleanupPerformance();
      cleanupBattery();
      cleanupNetwork();
    };
  }, [deviceInfo, setReducedAnimations]);

  return {
    deviceInfo,
    performanceSettings,
    isOptimizedForMobile: deviceInfo.isMobile || deviceInfo.isTablet,
    shouldReduceAnimations: performanceSettings.reduceAnimations,
  };
}
