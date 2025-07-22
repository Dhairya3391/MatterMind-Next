/**
 * Micro Interactions - Enhanced UI feedback components
 */

'use client';

import { motion, useMotionValue, useTransform } from 'framer-motion';
import { useState } from 'react';
import { useReducedMotion } from '@/hooks/useAnimations';
import { cn } from '@/lib/utils';
import { microInteractionVariants } from '@/lib/utils/animations';

interface InteractiveButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'default' | 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}

interface InteractiveCardProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  hoverable?: boolean;
}

interface FloatingActionButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

interface PulseIndicatorProps {
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'error';
  className?: string;
}

interface RippleEffectProps {
  children: React.ReactNode;
  className?: string;
  rippleColor?: string;
}

// Enhanced interactive button with micro-interactions
export function InteractiveButton({
  children,
  onClick,
  className,
  variant = 'default',
  size = 'md',
  disabled = false,
}: InteractiveButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isPressed, setIsPressed] = useState(false);

  const baseClasses =
    'relative overflow-hidden transition-colors duration-200 font-medium rounded-md';
  const variantClasses = {
    default:
      'bg-background border border-border hover:bg-accent hover:text-accent-foreground',
    primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
  };
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <motion.button
      className={cn(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      variants={prefersReducedMotion ? {} : microInteractionVariants.button}
      initial="idle"
      whileHover={disabled ? {} : 'hover'}
      whileTap={disabled ? {} : 'tap'}
      onClick={onClick}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onMouseLeave={() => setIsPressed(false)}
      disabled={disabled}
    >
      {children}

      {/* Ripple effect on press */}
      {!prefersReducedMotion && isPressed && (
        <motion.div
          className="absolute inset-0 bg-white/20 rounded-md"
          initial={{ scale: 0, opacity: 0.5 }}
          animate={{ scale: 1, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      )}
    </motion.button>
  );
}

// Enhanced interactive card with hover effects
export function InteractiveCard({
  children,
  onClick,
  className,
  hoverable = true,
}: InteractiveCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const y = useMotionValue(0);
  const boxShadow = useTransform(
    y,
    [-10, 0],
    ['0 8px 25px rgba(0, 0, 0, 0.15)', '0 1px 3px rgba(0, 0, 0, 0.1)']
  );

  return (
    <motion.div
      className={cn(
        'bg-card border border-border rounded-lg p-4 transition-colors duration-200',
        onClick && 'cursor-pointer',
        className
      )}
      variants={prefersReducedMotion ? {} : microInteractionVariants.card}
      initial="idle"
      whileHover={hoverable && !prefersReducedMotion ? 'hover' : {}}
      style={{ y, boxShadow }}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}

// Floating action button with physics-inspired animation
export function FloatingActionButton({
  children,
  onClick,
  className,
  position = 'bottom-right',
}: FloatingActionButtonProps) {
  const prefersReducedMotion = useReducedMotion();

  const positionClasses = {
    'bottom-right': 'fixed bottom-6 right-6',
    'bottom-left': 'fixed bottom-6 left-6',
    'top-right': 'fixed top-6 right-6',
    'top-left': 'fixed top-6 left-6',
  };

  return (
    <motion.button
      className={cn(
        'z-50 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg',
        'flex items-center justify-center transition-colors duration-200',
        'hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        positionClasses[position],
        className
      )}
      onClick={onClick}
      initial={prefersReducedMotion ? {} : { scale: 0, rotate: -180 }}
      animate={prefersReducedMotion ? {} : { scale: 1, rotate: 0 }}
      whileHover={prefersReducedMotion ? {} : { scale: 1.1 }}
      whileTap={prefersReducedMotion ? {} : { scale: 0.95 }}
      transition={{
        type: 'spring',
        stiffness: 300,
        damping: 20,
      }}
    >
      {children}
    </motion.button>
  );
}

// Pulse indicator for status/activity
export function PulseIndicator({
  active = true,
  size = 'md',
  color = 'primary',
  className,
}: PulseIndicatorProps) {
  const prefersReducedMotion = useReducedMotion();

  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };

  const colorClasses = {
    primary: 'bg-primary',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    error: 'bg-red-500',
  };

  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      <motion.div
        className={cn('rounded-full', sizeClasses[size], colorClasses[color])}
        animate={
          active && !prefersReducedMotion
            ? {
                scale: [1, 1.2, 1],
                opacity: [1, 0.7, 1],
              }
            : {}
        }
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Outer pulse ring */}
      {active && !prefersReducedMotion && (
        <motion.div
          className={cn(
            'absolute rounded-full border-2',
            sizeClasses[size],
            `border-${color === 'primary' ? 'primary' : color === 'success' ? 'green-500' : color === 'warning' ? 'yellow-500' : 'red-500'}`
          )}
          animate={{
            scale: [1, 2, 1],
            opacity: [0.7, 0, 0.7],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}
    </div>
  );
}

// Ripple effect wrapper
export function RippleEffect({
  children,
  className,
  rippleColor = 'rgba(255, 255, 255, 0.3)',
}: RippleEffectProps) {
  const [ripples, setRipples] = useState<
    Array<{ id: string; x: number; y: number }>
  >([]);
  const prefersReducedMotion = useReducedMotion();

  const createRipple = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const id = `ripple-${Date.now()}-${Math.random()}`;

    setRipples((prev) => [...prev, { id, x, y }]);

    setTimeout(() => {
      setRipples((prev) => prev.filter((ripple) => ripple.id !== id));
    }, 600);
  };

  return (
    <div
      className={cn('relative overflow-hidden', className)}
      onMouseDown={createRipple}
    >
      {children}

      {ripples.map((ripple) => (
        <motion.div
          key={ripple.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: ripple.x,
            top: ripple.y,
            backgroundColor: rippleColor,
          }}
          initial={{ scale: 0, opacity: 0.5 }}
          animate={{ scale: 4, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

// Magnetic button effect
export function MagneticButton({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    setMousePosition({
      x: (event.clientX - centerX) * 0.3,
      y: (event.clientY - centerY) * 0.3,
    });
  };

  const handleMouseLeave = () => {
    setMousePosition({ x: 0, y: 0 });
  };

  return (
    <motion.button
      className={cn('relative transition-colors duration-200', className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      animate={
        prefersReducedMotion
          ? {}
          : {
              x: mousePosition.x,
              y: mousePosition.y,
            }
      }
      transition={{
        type: 'spring',
        stiffness: 300,
        damping: 30,
      }}
    >
      {children}
    </motion.button>
  );
}

// Morphing icon button
export function MorphingIconButton({
  icon1,
  icon2,
  isToggled,
  onClick,
  className,
  ariaLabel,
}: {
  icon1: React.ReactNode;
  icon2: React.ReactNode;
  isToggled: boolean;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.button
      className={cn(
        'relative p-2 rounded-md transition-colors duration-200',
        'hover:bg-accent hover:text-accent-foreground',
        'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
        className
      )}
      onClick={onClick}
      aria-label={ariaLabel}
      whileHover={prefersReducedMotion ? {} : { scale: 1.05 }}
      whileTap={prefersReducedMotion ? {} : { scale: 0.95 }}
    >
      <motion.div
        animate={
          prefersReducedMotion
            ? {}
            : {
                rotate: isToggled ? 180 : 0,
                scale: isToggled ? 1.1 : 1,
              }
        }
        transition={{
          type: 'spring',
          stiffness: 200,
          damping: 15,
        }}
      >
        {isToggled ? icon2 : icon1}
      </motion.div>
    </motion.button>
  );
}
