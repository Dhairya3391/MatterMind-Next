/**
 * Animation Utilities - Framer Motion variants and configurations
 */

import type { Variants, Transition } from 'framer-motion';

// Common easing functions
export const easings = {
  easeInOut: [0.4, 0, 0.2, 1],
  easeOut: [0, 0, 0.2, 1],
  easeIn: [0.4, 0, 1, 1],
  sharp: [0.4, 0, 0.6, 1],
  spring: { type: 'spring', stiffness: 300, damping: 30 },
  springBouncy: { type: 'spring', stiffness: 400, damping: 10 },
  springGentle: { type: 'spring', stiffness: 200, damping: 20 },
} as const;

// Common durations
export const durations = {
  fast: 0.15,
  normal: 0.25,
  slow: 0.35,
  slower: 0.5,
} as const;

// Page transition variants
export const pageVariants: Variants = {
  initial: {
    opacity: 0,
    y: 20,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: durations.normal,
      ease: easings.easeOut,
    },
  },
  exit: {
    opacity: 0,
    y: -20,
    transition: {
      duration: durations.fast,
      ease: easings.easeIn,
    },
  },
};

// Modal/Dialog variants
export const modalVariants: Variants = {
  initial: {
    opacity: 0,
    scale: 0.95,
    y: 10,
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: durations.normal,
      ease: easings.easeOut,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 10,
    transition: {
      duration: durations.fast,
      ease: easings.easeIn,
    },
  },
};

// Sidebar slide variants
export const sidebarVariants: Variants = {
  closed: {
    x: '-100%',
    transition: {
      duration: durations.normal,
      ease: easings.easeInOut,
    },
  },
  open: {
    x: 0,
    transition: {
      duration: durations.normal,
      ease: easings.easeInOut,
    },
  },
};

// Toolbar variants
export const toolbarVariants: Variants = {
  hidden: {
    y: '100%',
    opacity: 0,
    transition: {
      duration: durations.normal,
      ease: easings.easeIn,
    },
  },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      duration: durations.normal,
      ease: easings.easeOut,
    },
  },
};

// Button interaction variants
export const buttonVariants: Variants = {
  idle: {
    scale: 1,
  },
  hover: {
    scale: 1.05,
    transition: easings.springBouncy,
  },
  tap: {
    scale: 0.95,
    transition: {
      duration: durations.fast,
    },
  },
};

// Card hover variants
export const cardVariants: Variants = {
  idle: {
    y: 0,
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  hover: {
    y: -2,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    transition: {
      duration: durations.normal,
      ease: easings.easeOut,
    },
  },
};

// List item stagger variants
export const listVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
};

export const listItemVariants: Variants = {
  hidden: {
    opacity: 0,
    x: -20,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: durations.normal,
      ease: easings.easeOut,
    },
  },
};

// Notification variants
export const notificationVariants: Variants = {
  initial: {
    opacity: 0,
    x: 300,
    scale: 0.8,
  },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: durations.normal,
      ease: easings.easeOut,
    },
  },
  exit: {
    opacity: 0,
    x: 300,
    scale: 0.8,
    transition: {
      duration: durations.fast,
      ease: easings.easeIn,
    },
  },
};

// Loading spinner variants
export const spinnerVariants: Variants = {
  animate: {
    rotate: 360,
    transition: {
      duration: 1,
      repeat: Infinity,
      ease: 'linear',
    },
  },
};

// Pulse variants for loading states
export const pulseVariants: Variants = {
  animate: {
    scale: [1, 1.05, 1],
    opacity: [0.5, 1, 0.5],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};

// Fade in/out variants
export const fadeVariants: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      duration: durations.normal,
      ease: easings.easeOut,
    },
  },
};

// Scale variants
export const scaleVariants: Variants = {
  hidden: {
    scale: 0,
    opacity: 0,
  },
  visible: {
    scale: 1,
    opacity: 1,
    transition: {
      duration: durations.normal,
      ease: easings.springGentle,
    },
  },
};

// Slide variants (for different directions)
export const slideVariants = {
  up: {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: durations.normal,
        ease: easings.easeOut,
      },
    },
  },
  down: {
    hidden: { y: -20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: durations.normal,
        ease: easings.easeOut,
      },
    },
  },
  left: {
    hidden: { x: 20, opacity: 0 },
    visible: {
      x: 0,
      opacity: 1,
      transition: {
        duration: durations.normal,
        ease: easings.easeOut,
      },
    },
  },
  right: {
    hidden: { x: -20, opacity: 0 },
    visible: {
      x: 0,
      opacity: 1,
      transition: {
        duration: durations.normal,
        ease: easings.easeOut,
      },
    },
  },
} as const;

// Physics object animation variants
export const physicsObjectVariants: Variants = {
  idle: {
    scale: 1,
    opacity: 0.8,
  },
  selected: {
    scale: 1.05,
    opacity: 1,
    transition: easings.springGentle,
  },
  hover: {
    scale: 1.02,
    opacity: 0.9,
    transition: easings.springBouncy,
  },
};

// Canvas interaction variants
export const canvasVariants: Variants = {
  idle: {
    cursor: 'default',
  },
  creating: {
    cursor: 'crosshair',
  },
  selecting: {
    cursor: 'pointer',
  },
  panning: {
    cursor: 'grab',
  },
  dragging: {
    cursor: 'grabbing',
  },
};

// Utility functions for creating custom animations
export const createStaggerAnimation = (
  staggerDelay: number = 0.1,
  childDelay: number = 0
): Transition => ({
  staggerChildren: staggerDelay,
  delayChildren: childDelay,
});

export const createSpringAnimation = (
  stiffness: number = 300,
  damping: number = 30
): Transition => ({
  type: 'spring',
  stiffness,
  damping,
});

export const createTimingAnimation = (
  duration: number = durations.normal,
  ease: readonly number[] | string = easings.easeOut
): Transition => ({
  duration,
  ease: ease as number[] | string,
});

// Reduced motion variants (for accessibility)
export const reducedMotionVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

// Helper function to get appropriate variants based on user preferences
export const getMotionVariants = (
  normalVariants: Variants,
  prefersReducedMotion: boolean = false
): Variants => {
  return prefersReducedMotion ? reducedMotionVariants : normalVariants;
};

// Enhanced micro-interaction variants
export const microInteractionVariants = {
  button: {
    idle: { scale: 1, y: 0 },
    hover: {
      scale: 1.02,
      y: -1,
      transition: { duration: durations.fast, ease: easings.easeOut },
    },
    tap: {
      scale: 0.98,
      y: 0,
      transition: { duration: durations.fast / 2 },
    },
  },
  card: {
    idle: {
      scale: 1,
      y: 0,
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
    },
    hover: {
      scale: 1.02,
      y: -4,
      boxShadow: '0 8px 25px rgba(0, 0, 0, 0.15)',
      transition: { duration: durations.normal, ease: easings.easeOut },
    },
  },
  icon: {
    idle: { rotate: 0, scale: 1 },
    hover: {
      rotate: 5,
      scale: 1.1,
      transition: { duration: durations.fast, ease: easings.springBouncy },
    },
    tap: {
      rotate: -5,
      scale: 0.95,
      transition: { duration: durations.fast / 2 },
    },
  },
  input: {
    idle: {
      scale: 1,
      borderColor: 'rgba(0, 0, 0, 0.1)',
    },
    focus: {
      scale: 1.01,
      borderColor: 'rgba(59, 130, 246, 0.5)',
      boxShadow: '0 0 0 2px rgba(59, 130, 246, 0.2)',
      transition: { duration: durations.fast, ease: easings.easeOut },
    },
  },
} as const;

// Physics-themed animation variants
export const physicsAnimationVariants = {
  bounce: {
    animate: {
      y: [0, -20, 0],
      transition: {
        duration: 0.6,
        ease: 'easeInOut',
        repeat: Infinity,
        repeatDelay: 2,
      },
    },
  },
  swing: {
    animate: {
      rotate: [-5, 5, -5],
      transition: {
        duration: 2,
        ease: 'easeInOut',
        repeat: Infinity,
      },
    },
  },
  float: {
    animate: {
      y: [0, -10, 0],
      transition: {
        duration: 3,
        ease: 'easeInOut',
        repeat: Infinity,
      },
    },
  },
  wobble: {
    animate: {
      rotate: [0, 5, -5, 0],
      transition: {
        duration: 0.8,
        ease: 'easeInOut',
      },
    },
  },
} as const;

// Theme transition variants
export const themeTransitionVariants: Variants = {
  light: {
    backgroundColor: '#ffffff',
    color: '#000000',
    transition: { duration: durations.normal, ease: easings.easeInOut },
  },
  dark: {
    backgroundColor: '#0a0a0a',
    color: '#ffffff',
    transition: { duration: durations.normal, ease: easings.easeInOut },
  },
};

// Loading state variants
export const loadingStateVariants = {
  skeleton: {
    animate: {
      opacity: [0.5, 1, 0.5],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
  },
  shimmer: {
    animate: {
      backgroundPosition: ['200% 0', '-200% 0'],
      transition: {
        duration: 2,
        repeat: Infinity,
        ease: 'linear',
      },
    },
  },
  dots: {
    animate: (i: number) => ({
      y: [0, -8, 0],
      transition: {
        duration: 0.6,
        repeat: Infinity,
        delay: i * 0.1,
        ease: 'easeInOut',
      },
    }),
  },
} as const;

// Utility function for creating custom spring animations
export const createCustomSpring = (
  stiffness: number = 300,
  damping: number = 30,
  mass: number = 1
): Transition => ({
  type: 'spring',
  stiffness,
  damping,
  mass,
});

// Utility function for creating custom timing animations with bezier curves
export const createCustomTiming = (
  duration: number = durations.normal,
  ease: readonly number[] | string = easings.easeOut
): Transition => ({
  duration,
  ease: ease as number[] | string,
});

// Gesture-based animation variants
export const gestureVariants = {
  swipe: {
    left: {
      x: -100,
      opacity: 0,
      transition: { duration: durations.fast, ease: easings.easeIn },
    },
    right: {
      x: 100,
      opacity: 0,
      transition: { duration: durations.fast, ease: easings.easeIn },
    },
    up: {
      y: -100,
      opacity: 0,
      transition: { duration: durations.fast, ease: easings.easeIn },
    },
    down: {
      y: 100,
      opacity: 0,
      transition: { duration: durations.fast, ease: easings.easeIn },
    },
  },
  pinch: {
    in: {
      scale: 0.8,
      transition: { duration: durations.fast, ease: easings.easeOut },
    },
    out: {
      scale: 1.2,
      transition: { duration: durations.fast, ease: easings.easeOut },
    },
  },
} as const;
