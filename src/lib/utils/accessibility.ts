/**
 * Accessibility Utilities
 * Provides helper functions for keyboard navigation, focus management, and screen reader support
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useUIStore } from '@/lib/stores/ui-store';
import { NotificationType } from '@/lib/types';

/**
 * Focus trap hook for modals and dialogs
 * Keeps focus within a container when Tab is pressed
 */
export function useFocusTrap(isActive: boolean = true) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActive) return;

    const container = containerRef.current;
    if (!container) return;

    // Save the previously focused element
    const previouslyFocused = document.activeElement as HTMLElement;

    // Focus the first focusable element in the container
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    } else {
      container.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const focusableElements = Array.from(
        container.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hasAttribute('disabled'));

      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    container.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      // Restore focus when unmounting
      if (previouslyFocused && 'focus' in previouslyFocused) {
        previouslyFocused.focus();
      }
    };
  }, [isActive]);

  return containerRef;
}

/**
 * Announce changes to screen readers using ARIA live regions
 */
export function useScreenReaderAnnouncement() {
  const [announcement, setAnnouncement] = useState<string>('');
  const [politeness, setPoliteness] = useState<'polite' | 'assertive'>(
    'polite'
  );

  const announce = useCallback(
    (message: string, isAssertive: boolean = false) => {
      setAnnouncement(''); // Clear previous announcement to ensure new one is read

      // Use setTimeout to ensure the DOM update cycle completes
      setTimeout(() => {
        setPoliteness(isAssertive ? 'assertive' : 'polite');
        setAnnouncement(message);
      }, 50);
    },
    []
  );

  return {
    announce,
    announcement,
    politeness,
  };
}

/**
 * Announce simulation changes to screen readers
 */
export function useSimulationAnnouncements() {
  const { addNotification } = useUIStore();
  const { announce } = useScreenReaderAnnouncement();

  const announceSimulationStart = useCallback(() => {
    announce('Simulation started');
    addNotification({
      type: NotificationType.INFO,
      title: 'Simulation',
      message: 'Simulation started',
      duration: 1500,
    });
  }, [announce, addNotification]);

  const announceSimulationPause = useCallback(() => {
    announce('Simulation paused');
    addNotification({
      type: NotificationType.INFO,
      title: 'Simulation',
      message: 'Simulation paused',
      duration: 1500,
    });
  }, [announce, addNotification]);

  const announceSimulationReset = useCallback(() => {
    announce('Simulation reset');
    addNotification({
      type: NotificationType.INFO,
      title: 'Simulation',
      message: 'Simulation reset',
      duration: 1500,
    });
  }, [announce, addNotification]);

  const announceObjectCreation = useCallback(
    (type: string) => {
      announce(`${type} object created`);
    },
    [announce]
  );

  const announceObjectSelection = useCallback(
    (count: number) => {
      if (count === 0) {
        announce('No objects selected');
      } else if (count === 1) {
        announce('1 object selected');
      } else {
        announce(`${count} objects selected`);
      }
    },
    [announce]
  );

  return {
    announceSimulationStart,
    announceSimulationPause,
    announceSimulationReset,
    announceObjectCreation,
    announceObjectSelection,
  };
}

/**
 * Hook for managing keyboard shortcuts
 */
export function useKeyboardShortcuts(
  shortcuts: Array<{
    key: string;
    ctrlKey?: boolean;
    shiftKey?: boolean;
    altKey?: boolean;
    metaKey?: boolean;
    action: () => void;
    description: string;
  }>,
  isEnabled: boolean = true
) {
  useEffect(() => {
    if (!isEnabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      for (const shortcut of shortcuts) {
        if (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          !!event.ctrlKey === !!shortcut.ctrlKey &&
          !!event.shiftKey === !!shortcut.shiftKey &&
          !!event.altKey === !!shortcut.altKey &&
          !!event.metaKey === !!shortcut.metaKey
        ) {
          event.preventDefault();
          shortcut.action();
          return;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcuts, isEnabled]);

  // Return a function to get all shortcut descriptions
  const getShortcutDescriptions = useCallback(() => {
    return shortcuts.map((shortcut) => {
      const keys = [];
      if (shortcut.ctrlKey) keys.push('Ctrl');
      if (shortcut.altKey) keys.push('Alt');
      if (shortcut.shiftKey) keys.push('Shift');
      if (shortcut.metaKey) keys.push('Cmd');
      keys.push(shortcut.key.toUpperCase());

      return {
        keys: keys.join('+'),
        description: shortcut.description,
      };
    });
  }, [shortcuts]);

  return { getShortcutDescriptions };
}

/**
 * Hook for managing focus within a list of items
 */
export function useListNavigation<T>(items: T[], initialIndex: number = -1) {
  const [focusedIndex, setFocusedIndex] = useState<number>(initialIndex);

  const navigateNext = useCallback(() => {
    if (items.length === 0) return;
    setFocusedIndex((prev) => (prev + 1) % items.length);
  }, [items]);

  const navigatePrevious = useCallback(() => {
    if (items.length === 0) return;
    setFocusedIndex((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
  }, [items]);

  const navigateTo = useCallback(
    (index: number) => {
      if (index >= 0 && index < items.length) {
        setFocusedIndex(index);
      }
    },
    [items]
  );

  const resetNavigation = useCallback(() => {
    setFocusedIndex(-1);
  }, []);

  return {
    focusedIndex,
    navigateNext,
    navigatePrevious,
    navigateTo,
    resetNavigation,
    focusedItem: focusedIndex >= 0 ? items[focusedIndex] : null,
  };
}

/**
 * Hook for detecting reduced motion preference
 */
export function useReducedMotionPreference() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const handleChange = () => {
      setPrefersReducedMotion(mediaQuery.matches);
    };

    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return prefersReducedMotion;
}

/**
 * Hook for detecting high contrast preference
 */
export function useHighContrastPreference() {
  const [prefersHighContrast, setPrefersHighContrast] = useState<boolean>(
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-contrast: more)').matches
      : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-contrast: more)');

    const handleChange = () => {
      setPrefersHighContrast(mediaQuery.matches);
    };

    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  return prefersHighContrast;
}

/**
 * Utility to create a keyboard accessible component
 */
export function createKeyboardAccessibleProps(
  onClick: () => void,
  label: string,
  role: string = 'button'
) {
  return {
    role,
    tabIndex: 0,
    'aria-label': label,
    onClick,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClick();
      }
    },
  };
}

/**
 * Utility to create ARIA attributes for a toggle button
 */
export function createToggleButtonProps(
  isPressed: boolean,
  label: string,
  pressedLabel?: string
) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-pressed': isPressed,
    'aria-label': isPressed && pressedLabel ? pressedLabel : label,
  };
}

/**
 * Utility to create ARIA attributes for a menu
 */
export function createMenuProps(label: string) {
  return {
    role: 'menu',
    'aria-label': label,
  };
}

/**
 * Utility to create ARIA attributes for a menu item
 */
export function createMenuItemProps(
  onClick: () => void,
  label: string,
  isDisabled: boolean = false,
  isSelected: boolean = false
) {
  return {
    role: 'menuitem',
    tabIndex: isDisabled ? -1 : 0,
    'aria-disabled': isDisabled,
    'aria-selected': isSelected,
    'aria-label': label,
    onClick: isDisabled ? undefined : onClick,
    onKeyDown: isDisabled
      ? undefined
      : (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        },
  };
}

/**
 * Utility to create ARIA attributes for a slider
 */
export function createSliderProps(
  value: number,
  min: number,
  max: number,
  step: number,
  label: string,
  onChange: (value: number) => void
) {
  return {
    role: 'slider',
    tabIndex: 0,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value,
    'aria-valuetext': `${value}`,
    'aria-label': label,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        onChange(Math.min(max, value + step));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        onChange(Math.max(min, value - step));
      } else if (e.key === 'Home') {
        e.preventDefault();
        onChange(min);
      } else if (e.key === 'End') {
        e.preventDefault();
        onChange(max);
      }
    },
  };
}

/**
 * Props for screen reader announcement component
 */
export interface ScreenReaderAnnouncementProps {
  announcement: string;
  politeness?: 'polite' | 'assertive';
}

/**
 * Get props for screen reader announcement component
 */
export function getScreenReaderAnnouncementProps({
  announcement,
  politeness = 'polite',
}: ScreenReaderAnnouncementProps) {
  return {
    'aria-live': politeness,
    'aria-atomic': 'true',
    className: 'sr-only',
    'data-testid': 'screen-reader-announcement',
    children: announcement,
  };
}

/**
 * Props for keyboard shortcut help component
 */
export interface KeyboardShortcutHelpProps {
  shortcuts: Array<{ keys: string; description: string }>;
  isOpen: boolean;
  onClose: () => void;
}

// Note: This is a utility function that should be imported in a React component
// The actual component should be implemented in a .tsx file
export function useKeyboardShortcutHelp({
  shortcuts,
  isOpen,
  onClose,
}: KeyboardShortcutHelpProps) {
  const focusTrapRef = useFocusTrap(isOpen);

  return {
    focusTrapRef,
    isOpen,
    onClose,
    shortcuts,
  };
}
