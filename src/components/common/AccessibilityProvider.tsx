'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import {
  useReducedMotionPreference,
  useHighContrastPreference,
} from '@/lib/utils/accessibility';
import { useUIStore } from '@/lib/stores/ui-store';
import { NotificationType } from '@/lib/types';

interface AccessibilityContextType {
  // Preferences
  prefersReducedMotion: boolean;
  prefersHighContrast: boolean;

  // Focus management
  focusedElementId: string | null;
  setFocusedElement: (id: string | null) => void;

  // Keyboard navigation
  isKeyboardNavigating: boolean;
  setIsKeyboardNavigating: (value: boolean) => void;

  // Screen reader announcements
  announce: (message: string, isAssertive?: boolean) => void;

  // Keyboard shortcuts
  showKeyboardShortcutsHelp: () => void;

  // Touch target size
  minTouchTargetSize: number;
}

const AccessibilityContext = createContext<
  AccessibilityContextType | undefined
>(undefined);

export function AccessibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Get system preferences
  const prefersReducedMotion = useReducedMotionPreference();
  const prefersHighContrast = useHighContrastPreference();

  // Focus management
  const [focusedElementId, setFocusedElementId] = useState<string | null>(null);

  // Keyboard navigation
  const [isKeyboardNavigating, setIsKeyboardNavigating] = useState(false);

  // Screen reader announcement state
  const [announcement, setAnnouncement] = useState('');
  const [announcementPoliteness, setAnnouncementPoliteness] = useState<
    'polite' | 'assertive'
  >('polite');

  // UI Store for notifications
  const { addNotification } = useUIStore();

  // Minimum touch target size (44px as per WCAG)
  const minTouchTargetSize = 44;

  // Handle keyboard navigation detection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Tab key indicates keyboard navigation
      if (e.key === 'Tab') {
        setIsKeyboardNavigating(true);
      }
    };

    const handleMouseDown = () => {
      // Mouse interaction disables keyboard navigation mode
      setIsKeyboardNavigating(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleMouseDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  // Focus outline class for the document based on keyboard navigation
  useEffect(() => {
    if (isKeyboardNavigating) {
      document.body.classList.add('keyboard-navigation');
    } else {
      document.body.classList.remove('keyboard-navigation');
    }
  }, [isKeyboardNavigating]);

  // Screen reader announcement function
  const announce = useCallback(
    (message: string, isAssertive: boolean = false) => {
      setAnnouncement(''); // Clear previous announcement to ensure new one is read

      // Use setTimeout to ensure the DOM update cycle completes
      setTimeout(() => {
        setAnnouncementPoliteness(isAssertive ? 'assertive' : 'polite');
        setAnnouncement(message);
      }, 50);
    },
    []
  );

  // Show keyboard shortcuts help
  const showKeyboardShortcutsHelp = useCallback(() => {
    addNotification({
      type: NotificationType.INFO,
      title: 'Keyboard Shortcuts',
      message: 'Press ? to view keyboard shortcuts',
      duration: 3000,
    });

    // TODO: Implement a modal for keyboard shortcuts
    // For now, we'll just show a notification
  }, [addNotification]);

  // Set focused element
  const setFocusedElement = useCallback((id: string | null) => {
    setFocusedElementId(id);
  }, []);

  // Context value
  const contextValue: AccessibilityContextType = {
    prefersReducedMotion,
    prefersHighContrast,
    focusedElementId,
    setFocusedElement,
    isKeyboardNavigating,
    setIsKeyboardNavigating,
    announce,
    showKeyboardShortcutsHelp,
    minTouchTargetSize,
  };

  return (
    <AccessibilityContext.Provider value={contextValue}>
      {children}

      {/* Screen reader announcement area */}
      <div
        aria-live={announcementPoliteness}
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      {/* Add global styles for keyboard focus */}
      <style jsx global>{`
        .keyboard-navigation :focus {
          outline: 2px solid var(--focus-ring, #0284c7) !important;
          outline-offset: 2px !important;
        }

        .keyboard-navigation :focus:not(:focus-visible) {
          outline: none !important;
        }

        .keyboard-navigation :focus-visible {
          outline: 2px solid var(--focus-ring, #0284c7) !important;
          outline-offset: 2px !important;
        }

        /* High contrast mode styles */
        @media (prefers-contrast: more) {
          :root {
            --focus-ring: #ff0 !important;
          }

          .keyboard-navigation :focus,
          .keyboard-navigation :focus-visible {
            outline: 3px solid var(--focus-ring) !important;
            outline-offset: 3px !important;
          }
        }
      `}</style>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);

  if (context === undefined) {
    throw new Error(
      'useAccessibility must be used within an AccessibilityProvider'
    );
  }

  return context;
}
