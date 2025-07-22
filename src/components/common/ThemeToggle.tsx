/**
 * Theme Toggle Component - Accessible theme switcher with animations
 */

'use client';

import { useTheme } from 'next-themes';
import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/lib/stores/ui-store';
import { useReducedMotion } from '@/hooks/useAnimations';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  variant?: 'default' | 'compact' | 'icon-only' | 'dropdown';
  className?: string;
  showLabel?: boolean;
  showDropdown?: boolean;
  ariaLabel?: string;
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
  showDropdown = false,
  ariaLabel,
}: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const { toggleTheme } = useUIStore();
  const [mounted, setMounted] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle dropdown keyboard navigation
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
        setFocusedIndex(-1);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isDropdownOpen) {
        setIsDropdownOpen(false);
        setFocusedIndex(-1);
        buttonRef.current?.focus();
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isDropdownOpen]);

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

  const themes = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ] as const;

  const handleThemeToggle = () => {
    if (showDropdown) {
      setIsDropdownOpen(!isDropdownOpen);
      return;
    }

    const currentIndex = themes.findIndex((t) => t.value === currentTheme);
    const nextTheme = themes[(currentIndex + 1) % themes.length];

    setTheme(nextTheme.value);
    toggleTheme();
  };

  const handleThemeSelect = (themeValue: string) => {
    setTheme(themeValue);
    toggleTheme();
    setIsDropdownOpen(false);
    setFocusedIndex(-1);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!showDropdown) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleThemeToggle();
      }
      return;
    }

    // Dropdown keyboard navigation
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isDropdownOpen && focusedIndex >= 0) {
        handleThemeSelect(themes[focusedIndex].value);
      } else {
        handleThemeToggle();
      }
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
        setFocusedIndex(0);
      } else {
        setFocusedIndex((prev) => (prev + 1) % themes.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (isDropdownOpen) {
        setFocusedIndex((prev) => (prev - 1 + themes.length) % themes.length);
      }
    }
  };

  if (showDropdown) {
    return (
      <div className="relative">
        <motion.div
          variants={prefersReducedMotion ? {} : buttonVariants}
          initial="idle"
          whileHover="hover"
          whileTap="tap"
        >
          <Button
            ref={buttonRef}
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
            aria-label={ariaLabel || 'Theme selector'}
            aria-expanded={isDropdownOpen}
            aria-haspopup="menu"
            title={label}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentTheme}
                variants={prefersReducedMotion ? {} : iconVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="flex items-center"
              >
                <Icon className="h-4 w-4" />
                {showLabel && variant !== 'icon-only' && (
                  <motion.span
                    className="ml-2 font-medium"
                    initial={prefersReducedMotion ? {} : { opacity: 0, x: -10 }}
                    animate={prefersReducedMotion ? {} : { opacity: 1, x: 0 }}
                    exit={prefersReducedMotion ? {} : { opacity: 0, x: 10 }}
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
            {!prefersReducedMotion && (
              <motion.div
                className="absolute inset-0 rounded-md bg-current opacity-0"
                whileTap={{
                  opacity: [0, 0.1, 0],
                  transition: { duration: 0.3 },
                }}
              />
            )}
          </Button>
        </motion.div>

        {/* Dropdown menu */}
        <AnimatePresence>
          {isDropdownOpen && (
            <motion.div
              ref={dropdownRef}
              className="absolute top-full mt-2 right-0 z-50 min-w-[120px] bg-popover border border-border rounded-md shadow-lg"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: -10 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: -10 }
              }
              transition={{ duration: 0.15 }}
              role="menu"
              aria-label="Theme options"
            >
              {themes.map((themeOption, index) => {
                const ThemeIcon = themeOption.icon;
                const isSelected = themeOption.value === currentTheme;
                const isFocused = index === focusedIndex;

                return (
                  <motion.button
                    key={themeOption.value}
                    className={cn(
                      'w-full flex items-center px-3 py-2 text-sm transition-colors',
                      'hover:bg-accent hover:text-accent-foreground',
                      'focus:bg-accent focus:text-accent-foreground focus:outline-none',
                      isFocused && 'bg-accent text-accent-foreground',
                      isSelected && 'bg-primary/10 text-primary'
                    )}
                    onClick={() => handleThemeSelect(themeOption.value)}
                    role="menuitem"
                    aria-current={isSelected ? 'true' : 'false'}
                    whileHover={prefersReducedMotion ? {} : { x: 2 }}
                    whileTap={prefersReducedMotion ? {} : { scale: 0.98 }}
                  >
                    <ThemeIcon className="h-4 w-4 mr-2" />
                    <span className="flex-1 text-left">
                      {themeOption.label}
                    </span>
                    {isSelected && <Check className="h-3 w-3 ml-2" />}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <motion.div
      variants={prefersReducedMotion ? {} : buttonVariants}
      initial="idle"
      whileHover="hover"
      whileTap="tap"
    >
      <Button
        ref={buttonRef}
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
        aria-label={
          ariaLabel ||
          `Switch to ${
            currentTheme === 'light'
              ? 'dark'
              : currentTheme === 'dark'
                ? 'system'
                : 'light'
          } theme`
        }
        title={label}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentTheme}
            variants={prefersReducedMotion ? {} : iconVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="flex items-center"
          >
            <Icon className="h-4 w-4" />
            {showLabel && variant !== 'icon-only' && (
              <motion.span
                className="ml-2 font-medium"
                initial={prefersReducedMotion ? {} : { opacity: 0, x: -10 }}
                animate={prefersReducedMotion ? {} : { opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? {} : { opacity: 0, x: 10 }}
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
        {!prefersReducedMotion && (
          <motion.div
            className="absolute inset-0 rounded-md bg-current opacity-0"
            whileTap={{
              opacity: [0, 0.1, 0],
              transition: { duration: 0.3 },
            }}
          />
        )}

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
