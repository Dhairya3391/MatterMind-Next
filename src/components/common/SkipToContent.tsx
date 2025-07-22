'use client';

import React from 'react';
import { useAccessibility } from './AccessibilityProvider';

interface SkipToContentProps {
  contentId?: string;
  label?: string;
  className?: string;
}

/**
 * SkipToContent - Accessible skip link for keyboard navigation
 * Allows keyboard users to bypass navigation and jump directly to main content
 */
export function SkipToContent({
  contentId = 'main-content',
  label = 'Skip to content',
  className = '',
}: SkipToContentProps) {
  const { isKeyboardNavigating } = useAccessibility();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const contentElement = document.getElementById(contentId);

    if (contentElement) {
      // Set tabindex to ensure the element can receive focus
      contentElement.setAttribute('tabindex', '-1');
      contentElement.focus();

      // Remove tabindex after focus to avoid affecting normal tab order
      contentElement.addEventListener(
        'blur',
        () => {
          contentElement.removeAttribute('tabindex');
        },
        { once: true }
      );
    }
  };

  return (
    <a
      href={`#${contentId}`}
      className={`skip-to-content ${className} ${
        isKeyboardNavigating ? 'focus:block' : ''
      }`}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          handleClick(e as unknown as React.MouseEvent);
        }
      }}
    >
      {label}
    </a>
  );
}
