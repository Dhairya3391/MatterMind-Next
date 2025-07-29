'use client';

import { useEffect } from 'react';
import { initializeHapticFeedback } from '@/lib/utils/haptic';

/**
 * HapticInitializer - Initialize haptic feedback system on first user interaction
 * This component ensures haptic feedback is only triggered after user interaction
 * to comply with browser security policies.
 */
export function HapticInitializer() {
  useEffect(() => {
    initializeHapticFeedback();
  }, []);

  return null;
}
