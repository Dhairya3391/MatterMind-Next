/**
 * Theme Toggle Component - Accessible theme switcher with animations
 */

'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/lib/stores/ui-store';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  variant?: 'default' | 'compact' | 'icon-only';
  className?: string;
  showLabel?: boolean;
}

const themeIcons = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

const themeLabels = {
  light: 'Light mode',
  dark: 'Dark mode',
  system: 'System theme',
};

const iconVariants = {
  initial: { scale: 0, rotate: -180, opacity: 0 },
  animate: {
    scale: 1,
    rotate: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 200,
      damping: 15,
    },
  },
  exit: {
    scale: 0,
    rotate: 180,
    opacity: 0,
    transition: {
      duration: 0.15,
    },
  },
};

const buttonVariants = {
  idle: {
    scale: 1,
  },
  hover: {
    scale: 1.05,
    transition: {
      type: 'spring',
      stiffness: 400,
      damping: 10,
    },
  },
  tap: {
    scale: 0.95,
    transition: {
      duration: 0.1,
    },
  },
};

export function ThemeToggle({
  variant = 'default',
  className,
  showLabel = true,
}: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const { toggleTheme } = useUIStore();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size={variant === 'compact' ? 'sm' : 'default'}
        className={cn('relative', className)}
        disabled
      >
        <div className="h-4 w-4" />
        {showLabel && variant !== 'icon-only' && (
          <span className="ml-2">Theme</span>
        )}
      </Button>
    );
  }

  const currentTheme = theme as keyof typeof themeIcons;
  const Icon = themeIcons[currentTheme] || Monitor;
  const label = themeLabels[currentTheme] || 'Toggle theme';

  const handleThemeToggle = () => {
    const themes = ['light', 'dark', 'system'] as const;
    const currentIndex = themes.indexOf(currentTheme);
    const nextTheme = themes[(currentIndex + 1) % themes.length];

    setTheme(nextTheme);
    toggleTheme();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleThemeToggle();
    }
  };

  return (
    <motion.div
      variants={buttonVariants}
      initial="idle"
      whileHover="hover"
      whileTap="tap"
    >
      <Button
        variant="ghost"
        size={variant === 'compact' ? 'sm' : 'default'}
        onClick={handleThemeToggle}
        onKeyDown={handleKeyDown}
        className={cn(
          'relative overflow-hidden transition-colors duration-200',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          variant === 'icon-only' && 'px-2',
          className
        )}
        aria-label={`Switch to ${
          currentTheme === 'light'
            ? 'dark'
            : currentTheme === 'dark'
              ? 'system'
              : 'light'
        } theme`}
        title={label}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentTheme}
            variants={iconVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="flex items-center"
          >
            <Icon className="h-4 w-4" />
            {showLabel && variant !== 'icon-only' && (
              <motion.span
                className="ml-2 font-medium"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                {currentTheme === 'system'
                  ? 'Auto'
                  : currentTheme.charAt(0).toUpperCase() +
                    currentTheme.slice(1)}
              </motion.span>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Ripple effect */}
        <motion.div
          className="absolute inset-0 rounded-md bg-current opacity-0"
          whileTap={{
            opacity: [0, 0.1, 0],
            transition: { duration: 0.3 },
          }}
        />

        {/* Theme indicator dot */}
        <motion.div
          className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary"
          initial={{ scale: 0 }}
          animate={{ scale: currentTheme !== 'system' ? 1 : 0 }}
          transition={{ duration: 0.2 }}
        />
      </Button>
    </motion.div>
  );
}
