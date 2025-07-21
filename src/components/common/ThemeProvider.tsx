/**
 * Theme Provider - Integrates next-themes with UI store and provides theme context
 */

'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '@/lib/stores/ui-store';
import { fadeVariants, durations } from '@/lib/utils/animations';
import type { ThemeProviderProps } from 'next-themes/dist/types';

interface CustomThemeProviderProps
  extends Omit<ThemeProviderProps, 'children'> {
  children: React.ReactNode;
}

export function ThemeProvider({
  children,
  ...props
}: CustomThemeProviderProps) {
  const { setSystemTheme, getEffectiveTheme } = useUIStore();
  const [mounted, setMounted] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // Listen for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      const systemTheme = e.matches ? 'dark' : 'light';
      setSystemTheme(systemTheme);

      // Update current theme if using system preference
      const effectiveTheme = getEffectiveTheme();
      if (effectiveTheme !== currentTheme) {
        setCurrentTheme(effectiveTheme);
      }
    };

    // Set initial system theme
    const initialSystemTheme = mediaQuery.matches ? 'dark' : 'light';
    setSystemTheme(initialSystemTheme);
    setCurrentTheme(getEffectiveTheme());

    // Listen for changes
    mediaQuery.addEventListener('change', handleSystemThemeChange);

    return () => {
      mediaQuery.removeEventListener('change', handleSystemThemeChange);
    };
  }, [mounted, setSystemTheme, getEffectiveTheme, currentTheme]);

  // Listen for theme changes from the store
  useEffect(() => {
    if (!mounted) return;

    const effectiveTheme = getEffectiveTheme();
    if (effectiveTheme !== currentTheme) {
      setCurrentTheme(effectiveTheme);
    }
  }, [mounted, getEffectiveTheme, currentTheme]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-pulse">
            <div className="h-8 w-8 bg-muted rounded-full"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
      storageKey="mattermind-theme"
      themes={['light', 'dark', 'system']}
      {...props}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTheme}
          variants={fadeVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          transition={{ duration: durations.fast }}
          className="min-h-screen"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </NextThemesProvider>
  );
}
