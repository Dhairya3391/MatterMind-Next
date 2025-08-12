'use client';

// Lightweight client-only component to set safe area CSS variables
import { useEffect } from 'react';
import { applySafeAreaCSSVariables } from '@/lib/utils/safe-area';

export function SafeAreaInitializer() {
  useEffect(() => {
    applySafeAreaCSSVariables();
  }, []);

  return null;
}
