/**
 * Animation Hooks - Custom hooks for common animation patterns
 */

import { useEffect, useState } from 'react';
import { useAnimation } from 'framer-motion';
import { durations, easings } from '@/lib/utils/animations';

// Hook for managing reduced motion preferences
export function useReducedMotion(): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReducedMotion;
}

// Hook for staggered animations
export function useStaggerAnimation(delay: number = 0.1) {
  const controls = useAnimation();

  const startAnimation = async () => {
    await controls.start('visible');
  };

  const resetAnimation = () => {
    controls.set('hidden');
  };

  const staggerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: delay,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: durations.normal,
        ease: easings.easeOut,
      },
    },
  };

  return {
    controls,
    startAnimation,
    resetAnimation,
    staggerVariants,
    itemVariants,
  };
}

// Hook for hover animations
export function useHoverAnimation() {
  const [isHovered, setIsHovered] = useState(false);

  const hoverProps = {
    onMouseEnter: () => setIsHovered(true),
    onMouseLeave: () => setIsHovered(false),
  };

  const hoverVariants = {
    idle: {
      scale: 1,
      y: 0,
    },
    hover: {
      scale: 1.02,
      y: -2,
      transition: {
        duration: durations.fast,
        ease: easings.easeOut,
      },
    },
  };

  return {
    isHovered,
    hoverProps,
    hoverVariants,
  };
}

// Hook for loading animations
export function useLoadingAnimation() {
  const controls = useAnimation();

  const startLoading = () => {
    controls.start({
      rotate: 360,
      transition: {
        duration: 1,
        repeat: Infinity,
        ease: 'linear',
      },
    });
  };

  const stopLoading = () => {
    controls.stop();
    controls.set({ rotate: 0 });
  };

  return {
    controls,
    startLoading,
    stopLoading,
  };
}

// Hook for entrance animations
export function useEntranceAnimation(delay: number = 0) {
  const controls = useAnimation();

  useEffect(() => {
    const timer = setTimeout(() => {
      controls.start('visible');
    }, delay * 1000);

    return () => clearTimeout(timer);
  }, [controls, delay]);

  const entranceVariants = {
    hidden: {
      opacity: 0,
      y: 30,
      scale: 0.95,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: durations.normal,
        ease: easings.easeOut,
      },
    },
  };

  return {
    controls,
    entranceVariants,
  };
}

// Hook for focus animations
export function useFocusAnimation() {
  const [isFocused, setIsFocused] = useState(false);

  const focusProps = {
    onFocus: () => setIsFocused(true),
    onBlur: () => setIsFocused(false),
  };

  const focusVariants = {
    idle: {
      scale: 1,
      boxShadow: '0 0 0 0px rgba(59, 130, 246, 0)',
    },
    focused: {
      scale: 1.02,
      boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.5)',
      transition: {
        duration: durations.fast,
        ease: easings.easeOut,
      },
    },
  };

  return {
    isFocused,
    focusProps,
    focusVariants,
  };
}

// Hook for scroll-triggered animations
export function useScrollAnimation(threshold: number = 0.1) {
  const [isVisible, setIsVisible] = useState(false);
  const controls = useAnimation();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          controls.start('visible');
        }
      },
      { threshold }
    );

    const element = document.querySelector('[data-scroll-animation]');
    if (element) {
      observer.observe(element);
    }

    return () => {
      if (element) {
        observer.unobserve(element);
      }
    };
  }, [controls, threshold]);

  const scrollVariants = {
    hidden: {
      opacity: 0,
      y: 50,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: durations.normal,
        ease: easings.easeOut,
      },
    },
  };

  return {
    isVisible,
    controls,
    scrollVariants,
  };
}

// Hook for ripple effect
export function useRippleAnimation() {
  const [ripples, setRipples] = useState<
    Array<{ id: string; x: number; y: number }>
  >([]);

  const createRipple = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const id = `ripple-${Date.now()}-${Math.random()}`;

    setRipples((prev) => [...prev, { id, x, y }]);

    // Remove ripple after animation
    setTimeout(() => {
      setRipples((prev) => prev.filter((ripple) => ripple.id !== id));
    }, 600);
  };

  const rippleVariants = {
    initial: {
      scale: 0,
      opacity: 0.5,
    },
    animate: {
      scale: 4,
      opacity: 0,
      transition: {
        duration: 0.6,
        ease: 'easeOut',
      },
    },
  };

  return {
    ripples,
    createRipple,
    rippleVariants,
  };
}

// Hook for physics-themed animations
export function usePhysicsAnimation() {
  const controls = useAnimation();

  const bounce = () => {
    controls.start({
      y: [0, -10, 0],
      transition: {
        duration: 0.6,
        ease: 'easeInOut',
      },
    });
  };

  const shake = () => {
    controls.start({
      x: [0, -5, 5, -5, 5, 0],
      transition: {
        duration: 0.5,
        ease: 'easeInOut',
      },
    });
  };

  const pulse = () => {
    controls.start({
      scale: [1, 1.1, 1],
      transition: {
        duration: 0.4,
        ease: 'easeInOut',
      },
    });
  };

  const rotate = () => {
    controls.start({
      rotate: [0, 180, 360],
      transition: {
        duration: 1,
        ease: 'easeInOut',
      },
    });
  };

  return {
    controls,
    bounce,
    shake,
    pulse,
    rotate,
  };
}
