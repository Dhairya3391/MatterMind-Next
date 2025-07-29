/**
 * Safe area utilities for handling device notches, home indicators, and other device-specific insets
 * Ensures UI elements are properly positioned on modern mobile devices
 *
 * Requirements: 9.5
 */

'use client';

import { useEffect, useState } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';

/**
 * Safe area insets interface
 */
export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Default safe area insets
 */
const DEFAULT_INSETS: SafeAreaInsets = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

/**
 * Hook to get and observe safe area insets
 */
export function useSafeAreaInsets() {
  const [insets, setInsets] = useState<SafeAreaInsets>(DEFAULT_INSETS);
  const safeAreaEnabled = useUIStore((state) => state.safeAreaEnabled);

  useEffect(() => {
    if (!safeAreaEnabled) {
      setInsets(DEFAULT_INSETS);
      return;
    }

    // Function to update insets from CSS environment variables
    const updateInsets = () => {
      // Check if environment variables are supported
      if (
        typeof window !== 'undefined' &&
        window.CSS &&
        window.CSS.supports &&
        window.CSS.supports('(padding-top: env(safe-area-inset-top))')
      ) {
        // Create a temporary element to read computed values
        const temp = document.createElement('div');
        temp.style.paddingTop = 'env(safe-area-inset-top)';
        temp.style.paddingRight = 'env(safe-area-inset-right)';
        temp.style.paddingBottom = 'env(safe-area-inset-bottom)';
        temp.style.paddingLeft = 'env(safe-area-inset-left)';
        temp.style.visibility = 'hidden';
        temp.style.position = 'absolute';
        document.body.appendChild(temp);

        // Get computed style
        const style = window.getComputedStyle(temp);

        // Parse values (remove 'px' and convert to number)
        const top = parseInt(style.paddingTop, 10) || 0;
        const right = parseInt(style.paddingRight, 10) || 0;
        const bottom = parseInt(style.paddingBottom, 10) || 0;
        const left = parseInt(style.paddingLeft, 10) || 0;

        // Remove temporary element
        document.body.removeChild(temp);

        // Update state
        setInsets({ top, right, bottom, left });
      }
    };

    // Initial update
    updateInsets();

    // Update on resize and orientation change
    window.addEventListener('resize', updateInsets);
    window.addEventListener('orientationchange', updateInsets);

    return () => {
      window.removeEventListener('resize', updateInsets);
      window.removeEventListener('orientationchange', updateInsets);
    };
  }, [safeAreaEnabled]);

  return insets;
}

/**
 * Apply safe area CSS variables to the document
 * This should be called in the root layout component
 */
export function applySafeAreaCSSVariables() {
  if (typeof document !== 'undefined') {
    // Add CSS variables to :root
    document.documentElement.style.setProperty(
      '--safe-area-inset-top',
      'env(safe-area-inset-top, 0px)'
    );
    document.documentElement.style.setProperty(
      '--safe-area-inset-right',
      'env(safe-area-inset-right, 0px)'
    );
    document.documentElement.style.setProperty(
      '--safe-area-inset-bottom',
      'env(safe-area-inset-bottom, 0px)'
    );
    document.documentElement.style.setProperty(
      '--safe-area-inset-left',
      'env(safe-area-inset-left, 0px)'
    );
  }
}

/**
 * Get CSS value for safe area padding
 * @param side - The side to get padding for
 * @param fallback - Fallback value if safe area is not supported
 */
export function getSafeAreaPadding(
  side: 'top' | 'right' | 'bottom' | 'left',
  fallback = '0px'
): string {
  return `var(--safe-area-inset-${side}, ${fallback})`;
}

/**
 * CSS class names for safe area padding
 */
export const safeAreaClasses = {
  paddingTop: 'pt-safe',
  paddingRight: 'pr-safe',
  paddingBottom: 'pb-safe',
  paddingLeft: 'pl-safe',
  marginTop: 'mt-safe',
  marginRight: 'mr-safe',
  marginBottom: 'mb-safe',
  marginLeft: 'ml-safe',
};

/**
 * Detect device orientation
 * @returns Current orientation: 'portrait' or 'landscape'
 */
export function getDeviceOrientation(): 'portrait' | 'landscape' {
  if (typeof window === 'undefined') return 'portrait';

  // Use matchMedia for more reliable orientation detection
  if (window.matchMedia) {
    const portrait = window.matchMedia('(orientation: portrait)');
    return portrait.matches ? 'portrait' : 'landscape';
  }

  // Fallback to window dimensions
  return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
}

/**
 * Hook to observe device orientation changes
 * @returns Current orientation: 'portrait' or 'landscape'
 */
export function useDeviceOrientation() {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(
    getDeviceOrientation()
  );

  useEffect(() => {
    const updateOrientation = () => {
      setOrientation(getDeviceOrientation());
    };

    // Initial update
    updateOrientation();

    // Listen for orientation changes
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);

    // Clean up
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  return orientation;
}

/**
 * Check if device has a notch (iPhone X and newer)
 * @returns Boolean indicating if device has a notch
 */
export function hasNotch(): boolean {
  if (typeof window === 'undefined') return false;

  // Check for iOS devices with notch
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) && !('MSStream' in window);

  if (!isIOS) return false;

  // iOS devices with notch have safe area insets
  const temp = document.createElement('div');
  temp.style.paddingTop = 'env(safe-area-inset-top)';
  document.body.appendChild(temp);
  const style = window.getComputedStyle(temp);
  const hasInset = parseInt(style.paddingTop, 10) > 0;
  document.body.removeChild(temp);

  return hasInset;
}

/**
 * Apply safe area styles to an element
 * @param element - DOM element to apply safe area styles to
 * @param sides - Sides to apply safe area padding to
 */
export function applySafeAreaToElement(
  element: HTMLElement,
  sides: Array<'top' | 'right' | 'bottom' | 'left'> = [
    'top',
    'right',
    'bottom',
    'left',
  ]
): void {
  if (!element) return;

  sides.forEach((side) => {
    const paddingProperty = `padding${side.charAt(0).toUpperCase() + side.slice(1)}`;
    element.style.setProperty(
      paddingProperty,
      `env(safe-area-inset-${side}, 0px)`
    );
  });
}
