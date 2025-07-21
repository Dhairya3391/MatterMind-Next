/**
 * Motion Wrapper - Reusable animation wrapper with accessibility support
 */

'use client';

import { motion, MotionProps } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  pageVariants,
  modalVariants,
  fadeVariants,
  scaleVariants,
  slideVariants,
  getMotionVariants,
} from '@/lib/utils/animations';

interface MotionWrapperProps extends MotionProps {
  children: React.ReactNode;
  variant?:
    | 'page'
    | 'modal'
    | 'fade'
    | 'scale'
    | 'slide-up'
    | 'slide-down'
    | 'slide-left'
    | 'slide-right';
  className?: string | undefined;
  as?: keyof JSX.IntrinsicElements;
  respectReducedMotion?: boolean;
}

const variantMap = {
  page: pageVariants,
  modal: modalVariants,
  fade: fadeVariants,
  scale: scaleVariants,
  'slide-up': slideVariants.up,
  'slide-down': slideVariants.down,
  'slide-left': slideVariants.left,
  'slide-right': slideVariants.right,
};

export function MotionWrapper({
  children,
  variant = 'fade',
  className,
  respectReducedMotion = true,
  ...motionProps
}: Omit<MotionWrapperProps, 'as'>) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (respectReducedMotion) {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReducedMotion(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => {
        setPrefersReducedMotion(e.matches);
      };

      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [respectReducedMotion]);

  const selectedVariants = variantMap[variant];
  const finalVariants = respectReducedMotion
    ? getMotionVariants(selectedVariants, prefersReducedMotion)
    : selectedVariants;

  // Use motion.div for all cases to avoid TypeScript issues
  return (
    <motion.div
      variants={finalVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
      className={className}
      {...motionProps}
    >
      {children}
    </motion.div>
  );
}

// Specialized wrappers for common use cases
export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string | undefined;
}) {
  return (
    <MotionWrapper variant="page" className={className}>
      {children}
    </MotionWrapper>
  );
}

export function ModalTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <MotionWrapper variant="modal" className={className}>
      {children}
    </MotionWrapper>
  );
}

export function FadeTransition({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <MotionWrapper variant="fade" className={className} transition={{ delay }}>
      {children}
    </MotionWrapper>
  );
}

export function SlideUpTransition({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <MotionWrapper
      variant="slide-up"
      className={className}
      transition={{ delay }}
    >
      {children}
    </MotionWrapper>
  );
}

// Stagger container for animating lists
export function StaggerContainer({
  children,
  className,
  staggerDelay = 0.1,
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: staggerDelay,
            delayChildren: 0.1,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

// Individual stagger item
export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.3,
            ease: 'easeOut',
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}
