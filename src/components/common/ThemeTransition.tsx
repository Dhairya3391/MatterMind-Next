/**
 * Theme Transition - Smooth theme switching with animations
 */

'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import { useUIStore } from '@/lib/stores/ui-store';
import {
  themeTransitionVariants,
  durations,
  easings,
} from '@/lib/utils/animations';

interface ThemeTransitionProps {
  children: React.ReactNode;
}

export function ThemeTransition({ children }: ThemeTransitionProps) {
  const { theme, systemTheme } = useTheme();
  const { getEffectiveTheme } = useUIStore();
  const [mounted, setMounted] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      const effectiveTheme = getEffectiveTheme();
      setCurrentTheme(effectiveTheme);
    }
  }, [theme, systemTheme, mounted, getEffectiveTheme]);

  if (!mounted) {
    return <div className="opacity-0">{children}</div>;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentTheme}
        variants={themeTransitionVariants}
        initial={currentTheme}
        animate={currentTheme}
        exit={currentTheme === 'light' ? 'dark' : 'light'}
        transition={{
          duration: durations.normal,
          ease: easings.easeInOut,
        }}
        className="min-h-screen"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// Theme-aware animation wrapper
export function ThemeAwareMotion({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { getEffectiveTheme } = useUIStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className={className}>{children}</div>;
  }

  const currentTheme = getEffectiveTheme();

  const themeVariants = {
    light: {
      backgroundColor: 'hsl(0 0% 100%)',
      color: 'hsl(222.2 84% 4.9%)',
      borderColor: 'hsl(214.3 31.8% 91.4%)',
    },
    dark: {
      backgroundColor: 'hsl(222.2 84% 4.9%)',
      color: 'hsl(210 40% 98%)',
      borderColor: 'hsl(217.2 32.6% 17.5%)',
    },
  };

  return (
    <motion.div
      className={className}
      animate={themeVariants[currentTheme]}
      transition={{
        duration: durations.normal,
        ease: easings.easeInOut,
      }}
    >
      {children}
    </motion.div>
  );
}

// Color transition utility for individual elements
export function useColorTransition() {
  const { getEffectiveTheme } = useUIStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const getColorVariants = (lightColor: string, darkColor: string) => {
    if (!mounted) return {};

    const currentTheme = getEffectiveTheme();

    return {
      light: { color: lightColor },
      dark: { color: darkColor },
      current: currentTheme,
    };
  };

  const getBgVariants = (lightBg: string, darkBg: string) => {
    if (!mounted) return {};

    const currentTheme = getEffectiveTheme();

    return {
      light: { backgroundColor: lightBg },
      dark: { backgroundColor: darkBg },
      current: currentTheme,
    };
  };

  return {
    mounted,
    getColorVariants,
    getBgVariants,
  };
}
