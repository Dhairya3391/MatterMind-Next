/**
 * Loading Spinner Component - Animated loading indicator with Framer Motion
 */

'use client';

import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  text?: string;
  variant?: 'spinner' | 'dots' | 'pulse';
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-12 w-12',
};

const spinVariants = {
  animate: {
    rotate: 360,
    transition: {
      duration: 1,
      repeat: Infinity,
      ease: 'linear',
    },
  },
};

const pulseVariants = {
  animate: {
    scale: [1, 1.2, 1],
    opacity: [0.5, 1, 0.5],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

const dotsVariants = {
  animate: {
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const dotVariants = {
  animate: {
    y: [0, -10, 0],
    transition: {
      duration: 0.6,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

function SpinnerVariant({
  size,
  className,
}: {
  size: string;
  className?: string | undefined;
}) {
  return (
    <motion.div
      variants={spinVariants}
      animate="animate"
      className={cn('inline-block', className)}
    >
      <Loader2 className={size} />
    </motion.div>
  );
}

function DotsVariant({
  size,
  className,
}: {
  size: string;
  className?: string | undefined;
}) {
  const dotSize =
    size === 'h-4 w-4'
      ? 'h-1 w-1'
      : size === 'h-6 w-6'
        ? 'h-1.5 w-1.5'
        : size === 'h-8 w-8'
          ? 'h-2 w-2'
          : 'h-3 w-3';

  return (
    <motion.div
      variants={dotsVariants}
      animate="animate"
      className={cn('flex space-x-1', className)}
    >
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          variants={dotVariants}
          className={cn('rounded-full bg-current', dotSize)}
        />
      ))}
    </motion.div>
  );
}

function PulseVariant({
  size,
  className,
}: {
  size: string;
  className?: string | undefined;
}) {
  return (
    <motion.div
      variants={pulseVariants}
      animate="animate"
      className={cn('rounded-full bg-current', size, className)}
    />
  );
}

export function LoadingSpinner({
  size = 'md',
  className,
  text,
  variant = 'spinner',
}: LoadingSpinnerProps) {
  const sizeClass = sizeClasses[size];

  const renderVariant = () => {
    switch (variant) {
      case 'dots':
        return <DotsVariant size={sizeClass} className={className} />;
      case 'pulse':
        return <PulseVariant size={sizeClass} className={className} />;
      default:
        return <SpinnerVariant size={sizeClass} className={className} />;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-2">
      {renderVariant()}
      {text && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-sm text-muted-foreground"
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}
