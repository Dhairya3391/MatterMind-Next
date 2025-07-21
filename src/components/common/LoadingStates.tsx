/**
 * Loading States - Comprehensive loading components with animations
 */

'use client';

import { motion } from 'framer-motion';
import { Loader2, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  spinnerVariants,
  pulseVariants,
  fadeVariants,
  durations,
  easings,
} from '@/lib/utils/animations';

interface LoadingOverlayProps {
  isLoading: boolean;
  text?: string;
  variant?: 'spinner' | 'pulse' | 'physics';
  className?: string;
}

interface LoadingButtonProps {
  isLoading: boolean;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

interface LoadingCardProps {
  isLoading: boolean;
  children: React.ReactNode;
  className?: string;
  loadingText?: string;
}

// Physics-themed loading animation
const physicsVariants = {
  animate: {
    rotate: [0, 180, 360],
    scale: [1, 1.1, 1],
    transition: {
      duration: 2,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

const bounceVariants = {
  animate: {
    y: [0, -10, 0],
    transition: {
      duration: 0.6,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// Full-screen loading overlay
export function LoadingOverlay({
  isLoading,
  text = 'Loading...',
  variant = 'spinner',
  className,
}: LoadingOverlayProps) {
  if (!isLoading) return null;

  const renderLoadingIcon = () => {
    switch (variant) {
      case 'pulse':
        return (
          <motion.div
            variants={pulseVariants}
            animate="animate"
            className="w-12 h-12 rounded-full bg-primary"
          />
        );
      case 'physics':
        return (
          <motion.div
            variants={physicsVariants}
            animate="animate"
            className="w-12 h-12 flex items-center justify-center"
          >
            <Zap className="w-8 h-8 text-primary" />
          </motion.div>
        );
      default:
        return (
          <motion.div variants={spinnerVariants} animate="animate">
            <Loader2 className="w-8 h-8 text-primary" />
          </motion.div>
        );
    }
  };

  return (
    <motion.div
      variants={fadeVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center',
        'bg-background/80 backdrop-blur-sm',
        className
      )}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: durations.normal, ease: easings.easeOut }}
        className="flex flex-col items-center space-y-4 p-6 rounded-lg bg-card border shadow-lg"
      >
        {renderLoadingIcon()}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: durations.normal }}
          className="text-sm text-muted-foreground font-medium"
        >
          {text}
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

// Loading button with spinner
export function LoadingButton({
  isLoading,
  children,
  className,
  disabled,
  ...props
}: LoadingButtonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        'relative inline-flex items-center justify-center',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      <motion.span
        animate={{ opacity: isLoading ? 0 : 1 }}
        transition={{ duration: durations.fast }}
        className="flex items-center"
      >
        {children}
      </motion.span>

      {isLoading && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: durations.fast }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <motion.div variants={spinnerVariants} animate="animate">
            <Loader2 className="w-4 h-4" />
          </motion.div>
        </motion.div>
      )}
    </button>
  );
}

// Loading card wrapper
export function LoadingCard({
  isLoading,
  children,
  className,
  loadingText = 'Loading...',
}: LoadingCardProps) {
  return (
    <div className={cn('relative', className)}>
      <motion.div
        animate={{ opacity: isLoading ? 0.3 : 1 }}
        transition={{ duration: durations.normal }}
      >
        {children}
      </motion.div>

      {isLoading && (
        <motion.div
          variants={fadeVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm rounded-lg"
        >
          <div className="flex flex-col items-center space-y-2">
            <motion.div variants={spinnerVariants} animate="animate">
              <Loader2 className="w-6 h-6 text-primary" />
            </motion.div>
            <p className="text-xs text-muted-foreground">{loadingText}</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// Inline loading spinner
export function InlineLoader({
  size = 'sm',
  className,
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClasses = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  return (
    <motion.div
      variants={spinnerVariants}
      animate="animate"
      className={cn('inline-block', className)}
    >
      <Loader2 className={sizeClasses[size]} />
    </motion.div>
  );
}

// Progress bar with animation
export function ProgressBar({
  progress,
  className,
  showPercentage = false,
}: {
  progress: number;
  className?: string;
  showPercentage?: boolean;
}) {
  const clampedProgress = Math.max(0, Math.min(100, progress));

  return (
    <div className={cn('w-full', className)}>
      <div className="flex justify-between items-center mb-1">
        {showPercentage && (
          <motion.span
            key={clampedProgress}
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-muted-foreground font-medium"
          >
            {Math.round(clampedProgress)}%
          </motion.span>
        )}
      </div>
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <motion.div
          className="h-full bg-primary rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${clampedProgress}%` }}
          transition={{
            duration: durations.normal,
            ease: easings.easeOut,
          }}
        />
      </div>
    </div>
  );
}

// Skeleton loader with physics theme
export function PhysicsSkeletonLoader({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center space-x-3">
        <motion.div
          variants={bounceVariants}
          animate="animate"
          className="w-8 h-8 bg-muted rounded-full"
        />
        <div className="space-y-2 flex-1">
          <motion.div
            variants={pulseVariants}
            animate="animate"
            className="h-3 bg-muted rounded w-1/3"
          />
          <motion.div
            variants={pulseVariants}
            animate="animate"
            className="h-2 bg-muted rounded w-1/2"
            transition={{ delay: 0.2 }}
          />
        </div>
      </div>

      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            variants={pulseVariants}
            animate="animate"
            className="h-2 bg-muted rounded"
            transition={{ delay: i * 0.1 }}
            style={{ width: `${100 - i * 10}%` }}
          />
        ))}
      </div>
    </div>
  );
}

// Loading dots animation
export function LoadingDots({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const dotSizes = {
    sm: 'w-1 h-1',
    md: 'w-1.5 h-1.5',
    lg: 'w-2 h-2',
  };

  const dotVariants = {
    animate: (i: number) => ({
      y: [0, -8, 0],
      transition: {
        duration: 0.6,
        repeat: Infinity,
        delay: i * 0.1,
        ease: 'easeInOut',
      },
    }),
  };

  return (
    <div className={cn('flex space-x-1', className)}>
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          custom={i}
          variants={dotVariants}
          animate="animate"
          className={cn('rounded-full bg-current', dotSizes[size])}
        />
      ))}
    </div>
  );
}
