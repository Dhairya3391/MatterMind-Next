/**
 * Animated Button - Enhanced button with micro-interactions and animations
 */

'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { Button, ButtonProps } from '@/components/ui/button';
import { useRippleAnimation } from '@/hooks';
import { cn } from '@/lib/utils';
import { durations, easings } from '@/lib/utils/animations';

interface AnimatedButtonProps extends ButtonProps {
  loading?: boolean;
  ripple?: boolean;
  bounce?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

export function AnimatedButton({
  children,
  loading = false,
  ripple = true,
  bounce = false,
  icon,
  iconPosition = 'left',
  className,
  disabled,
  onClick,
  ...props
}: AnimatedButtonProps) {
  const { ripples, createRipple, rippleVariants } = useRippleAnimation();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (ripple && !disabled && !loading) {
      createRipple(event);
    }
    onClick?.(event);
  };

  const buttonVariants = {
    idle: {
      scale: 1,
      y: 0,
    },
    hover: {
      scale: bounce ? 1.05 : 1.02,
      y: bounce ? -2 : 0,
      transition: {
        duration: durations.fast,
        ease: easings.easeOut,
      },
    },
    tap: {
      scale: 0.98,
      y: bounce ? 1 : 0,
      transition: {
        duration: durations.fast / 2,
      },
    },
  };

  const iconVariants = {
    idle: { rotate: 0, scale: 1 },
    hover: {
      rotate: loading ? 0 : 5,
      scale: 1.1,
      transition: {
        duration: durations.fast,
        ease: easings.easeOut,
      },
    },
  };

  const loadingVariants = {
    animate: {
      rotate: 360,
      transition: {
        duration: 1,
        repeat: Infinity,
        ease: 'linear',
      },
    },
  };

  return (
    <motion.div
      className="relative inline-block"
      variants={buttonVariants}
      initial="idle"
      whileHover={!disabled && !loading ? 'hover' : 'idle'}
      whileTap={!disabled && !loading ? 'tap' : 'idle'}
    >
      <Button
        className={cn(
          'relative overflow-hidden transition-colors duration-200',
          'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          className
        )}
        disabled={disabled || loading}
        onClick={handleClick}
        {...props}
      >
        {/* Content */}
        <motion.div
          className="flex items-center justify-center space-x-2"
          animate={{ opacity: loading ? 0.7 : 1 }}
          transition={{ duration: durations.fast }}
        >
          {/* Left icon */}
          {icon && iconPosition === 'left' && (
            <motion.div variants={iconVariants}>{icon}</motion.div>
          )}

          {/* Loading spinner */}
          <AnimatePresence>
            {loading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: durations.fast }}
                className="mr-2"
              >
                <motion.div variants={loadingVariants} animate="animate">
                  <Loader2 className="h-4 w-4" />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Button text */}
          <motion.span
            animate={{ x: loading ? 4 : 0 }}
            transition={{ duration: durations.fast }}
          >
            {children}
          </motion.span>

          {/* Right icon */}
          {icon && iconPosition === 'right' && (
            <motion.div variants={iconVariants}>{icon}</motion.div>
          )}
        </motion.div>

        {/* Ripple effects */}
        <AnimatePresence>
          {ripples.map((ripple) => (
            <motion.div
              key={ripple.id}
              className="absolute rounded-full bg-current opacity-30 pointer-events-none"
              style={{
                left: ripple.x - 10,
                top: ripple.y - 10,
                width: 20,
                height: 20,
              }}
              variants={rippleVariants}
              initial="initial"
              animate="animate"
              exit="initial"
            />
          ))}
        </AnimatePresence>

        {/* Hover glow effect */}
        <motion.div
          className="absolute inset-0 rounded-md bg-current opacity-0"
          whileHover={{
            opacity: [0, 0.05, 0],
            transition: { duration: 0.6 },
          }}
        />
      </Button>
    </motion.div>
  );
}

// Specialized animated button variants
export function PhysicsButton({
  children,
  ...props
}: Omit<AnimatedButtonProps, 'bounce' | 'icon'>) {
  return (
    <AnimatedButton
      bounce
      icon={<div className="w-2 h-2 bg-current rounded-full" />}
      iconPosition="left"
      {...props}
    >
      {children}
    </AnimatedButton>
  );
}

export function FloatingActionButton({
  children,
  className,
  ...props
}: AnimatedButtonProps) {
  return (
    <AnimatedButton
      className={cn(
        'rounded-full w-12 h-12 p-0 shadow-lg hover:shadow-xl',
        'bg-primary text-primary-foreground',
        className
      )}
      bounce
      {...props}
    >
      {children}
    </AnimatedButton>
  );
}
