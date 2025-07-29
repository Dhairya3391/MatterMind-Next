/**
 * Haptic feedback utilities for mobile devices
 * Provides tactile feedback for touch interactions
 *
 * Requirements: 9.4
 */

/**
 * Haptic feedback intensity types
 */
export type HapticIntensity =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error';

/**
 * Vibration patterns for different intensities (in milliseconds)
 */
const VIBRATION_PATTERNS: Record<HapticIntensity, number[]> = {
  light: [10],
  medium: [20],
  heavy: [30],
  success: [10, 30, 10],
  warning: [30, 50, 30],
  error: [50, 100, 50],
};

/**
 * Track user interaction state
 */
let hasUserInteracted = false;

/**
 * Initialize haptic feedback system - should be called after first user interaction
 */
export function initializeHapticFeedback(): void {
  if (typeof window === 'undefined') return;

  const handleFirstInteraction = () => {
    hasUserInteracted = true;
    // Remove listeners after first interaction
    window.removeEventListener('touchstart', handleFirstInteraction);
    window.removeEventListener('click', handleFirstInteraction);
    window.removeEventListener('keydown', handleFirstInteraction);
  };

  // Listen for first user interaction
  window.addEventListener('touchstart', handleFirstInteraction, {
    passive: true,
  });
  window.addEventListener('click', handleFirstInteraction);
  window.addEventListener('keydown', handleFirstInteraction);
}

/**
 * Check if haptic feedback is supported
 */
export function isHapticFeedbackSupported(): boolean {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator;
}

/**
 * Check if device is iOS with haptic engine
 */
export function isIOSHapticSupported(): boolean {
  if (typeof window === 'undefined') return false;

  // Check for iOS devices that might support haptic feedback
  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;

  // iOS 10+ supports haptic feedback
  const iOSVersion = isIOS
    ? parseInt((navigator.userAgent.match(/OS (\d+)_/i) || [])[1], 10)
    : 0;

  return isIOS && iOSVersion >= 10;
}

/**
 * Trigger haptic feedback with specified intensity
 * @param intensity - The intensity of the haptic feedback
 * @returns Whether the haptic feedback was triggered successfully
 */
export function triggerHapticFeedback(
  intensity: HapticIntensity = 'light'
): boolean {
  // Don't trigger haptic feedback before user interaction
  if (!hasUserInteracted) {
    return false;
  }

  // Try iOS haptic feedback first if available
  if (isIOSHapticSupported()) {
    try {
      // Use iOS-specific haptic feedback if available
      if (
        'Haptics' in window &&
        (window as unknown as { Haptics?: unknown }).Haptics
      ) {
        const haptics = (
          window as unknown as {
            Haptics: {
              impact: (options: { style: string }) => void;
              notification: (options: { type: string }) => void;
            };
          }
        ).Haptics;

        switch (intensity) {
          case 'light':
            haptics.impact({ style: 'light' });
            break;
          case 'medium':
            haptics.impact({ style: 'medium' });
            break;
          case 'heavy':
            haptics.impact({ style: 'heavy' });
            break;
          case 'success':
            haptics.notification({ type: 'success' });
            break;
          case 'warning':
            haptics.notification({ type: 'warning' });
            break;
          case 'error':
            haptics.notification({ type: 'error' });
            break;
        }
        return true;
      }
    } catch (error) {
      console.warn('iOS haptic feedback failed:', error);
      // Fall back to vibration API
    }
  }

  // Fall back to standard vibration API
  if (!isHapticFeedbackSupported()) {
    return false;
  }

  try {
    navigator.vibrate(VIBRATION_PATTERNS[intensity]);
    return true;
  } catch (error) {
    console.error('Failed to trigger haptic feedback:', error);
    return false;
  }
}

/**
 * Haptic feedback utility object with methods for different intensities
 */
export const haptic = {
  light: () => triggerHapticFeedback('light'),
  medium: () => triggerHapticFeedback('medium'),
  heavy: () => triggerHapticFeedback('heavy'),
  success: () => triggerHapticFeedback('success'),
  warning: () => triggerHapticFeedback('warning'),
  error: () => triggerHapticFeedback('error'),
  isSupported: isHapticFeedbackSupported,

  // Semantic feedback methods for specific interactions
  selection: () => triggerHapticFeedback('light'),
  impact: () => triggerHapticFeedback('medium'),
  notification: () => triggerHapticFeedback('success'),
  errorFeedback: () => triggerHapticFeedback('error'),

  // Disable haptic feedback (for battery saving)
  disable: () => {
    // This is a placeholder - in a real implementation, we would
    // set a flag to disable haptic feedback
  },

  // Enable haptic feedback
  enable: () => {
    // This is a placeholder - in a real implementation, we would
    // clear the flag that disables haptic feedback
  },
};
