'use client';

import React from 'react';
import { motion, type Variants, type MotionProps } from 'framer-motion';
import { useUIStore } from '@/lib/stores/ui-store';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { reducedMotionVariants } from '@/lib/utils/animations';

interface MobileOptimizedMotionProps extends MotionProps {
  children: React.ReactNode;
  variants?: Variants;
  reducedVariants?: Variants;
  as?: keyof JSX.IntrinsicElements;
  optimizeOnMobile?: boolean;
  disableOnLowPerformance?: boolean;
  // HTML attributes
  className?: string;
  onClick?: (event: React.MouseEvent) => void;
  role?: string;
  tabIndex?: number;
  'aria-label'?: string;
  'data-sidebar'?: boolean;
}

/**
 * MobileOptimizedMotion - A wrapper component that automatically adjusts animations
 * based on device capabilities and user preferences
 *
 * Requirements: 9.3
 */
export function MobileOptimizedMotion({
  children,
  variants,
  reducedVariants = reducedMotionVariants,
  as = 'div',
  optimizeOnMobile = true,
  disableOnLowPerformance = true,
  ...props
}: MobileOptimizedMotionProps) {
  const { isMobile, isLowPerformanceDevice } = useBreakpoint();
  const reducedAnimations = useUIStore((state) => state.reducedAnimations);

  // Determine if we should use reduced animations
  const shouldReduceAnimations =
    reducedAnimations ||
    (optimizeOnMobile && isMobile) ||
    (disableOnLowPerformance && isLowPerformanceDevice);

  // Use appropriate variants based on device capabilities
  const effectiveVariants = shouldReduceAnimations ? reducedVariants : variants;

  // Create props with variants if they exist
  const motionProps = {
    ...(effectiveVariants && { variants: effectiveVariants }),
    ...props,
  };

  // Use specific motion component based on element type
  switch (as) {
    case 'button':
      return <motion.button {...motionProps}>{children}</motion.button>;
    case 'section':
      return <motion.section {...motionProps}>{children}</motion.section>;
    case 'article':
      return <motion.article {...motionProps}>{children}</motion.article>;
    case 'header':
      return <motion.header {...motionProps}>{children}</motion.header>;
    case 'nav':
      return <motion.nav {...motionProps}>{children}</motion.nav>;
    case 'aside':
      return <motion.aside {...motionProps}>{children}</motion.aside>;
    case 'main':
      return <motion.main {...motionProps}>{children}</motion.main>;
    case 'span':
      return <motion.span {...motionProps}>{children}</motion.span>;
    case 'p':
      return <motion.p {...motionProps}>{children}</motion.p>;
    case 'h1':
      return <motion.h1 {...motionProps}>{children}</motion.h1>;
    case 'h2':
      return <motion.h2 {...motionProps}>{children}</motion.h2>;
    case 'h3':
      return <motion.h3 {...motionProps}>{children}</motion.h3>;
    case 'ul':
      return <motion.ul {...motionProps}>{children}</motion.ul>;
    case 'li':
      return <motion.li {...motionProps}>{children}</motion.li>;
    default:
      return <motion.div {...motionProps}>{children}</motion.div>;
  }
}

/**
 * MobileOptimizedItem - A simpler version for list items and small components
 */
export function MobileOptimizedItem({
  children,
  variants,
  reducedVariants = reducedMotionVariants,
  as = 'div',
  optimizeOnMobile = true,
  disableOnLowPerformance = true,
  ...props
}: MobileOptimizedMotionProps) {
  const { isMobile, isLowPerformanceDevice } = useBreakpoint();
  const reducedAnimations = useUIStore((state) => state.reducedAnimations);

  // For small items, we might want to disable animations completely on low-end devices
  const shouldDisableAnimations =
    (disableOnLowPerformance && isLowPerformanceDevice) ||
    (optimizeOnMobile && isMobile && reducedAnimations);

  // Use reduced animations on mobile, or disable completely on low-end devices
  const effectiveVariants = shouldDisableAnimations
    ? reducedMotionVariants // Use minimal animations instead of none
    : reducedAnimations
      ? reducedVariants
      : variants;

  // Create props with variants if they exist
  const motionProps = {
    ...(effectiveVariants && { variants: effectiveVariants }),
    ...props,
  };

  // Use specific motion component based on element type
  switch (as) {
    case 'button':
      return <motion.button {...motionProps}>{children}</motion.button>;
    case 'span':
      return <motion.span {...motionProps}>{children}</motion.span>;
    case 'li':
      return <motion.li {...motionProps}>{children}</motion.li>;
    default:
      return <motion.div {...motionProps}>{children}</motion.div>;
  }
}
