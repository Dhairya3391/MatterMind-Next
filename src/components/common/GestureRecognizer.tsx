'use client';

import React, { useRef, useCallback, useEffect, useState } from 'react';
import { useTouchGestures } from '@/hooks/useTouchGestures';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { useMobileOptimization } from '@/lib/utils/mobile-optimization';
import { haptic } from '@/lib/utils/haptic';
import { cn } from '@/lib/utils';
import type { GestureData } from '@/lib/types/ui';

interface GestureRecognizerProps {
  children: React.ReactNode;
  className?: string;
  onTap?: (data: GestureData) => void;
  onDoubleTap?: (data: GestureData) => void;
  onLongPress?: (data: GestureData) => void;
  onPinch?: (data: GestureData) => void;
  onPan?: (data: GestureData) => void;
  onSwipe?: (data: GestureData) => void;
  onRotate?: (data: GestureData) => void;
  enableHapticFeedback?: boolean;
  enableVisualFeedback?: boolean;
  disabled?: boolean;
  gestureThreshold?: {
    tap?: number;
    longPress?: number;
    pinch?: number;
    swipe?: number;
    pan?: number;
  };
}

/**
 * GestureRecognizer - Advanced touch gesture recognition component
 * Provides comprehensive gesture support with visual and haptic feedback
 *
 * Requirements: 9.1, 9.4
 */
export function GestureRecognizer({
  children,
  className,
  onTap,
  onDoubleTap,
  onLongPress,
  onPinch,
  onPan,
  onSwipe,
  onRotate,
  enableHapticFeedback = true,
  enableVisualFeedback = true,
  disabled = false,
  gestureThreshold = {},
}: GestureRecognizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isMobile, hasTouch } = useBreakpoint();
  const { deviceInfo, shouldReduceAnimations } = useMobileOptimization();
  const [visualFeedbacks, setVisualFeedbacks] = useState<
    Array<{
      id: string;
      x: number;
      y: number;
      type: string;
      timestamp: number;
    }>
  >([]);

  // Enhanced gesture handlers with mobile-optimized feedback
  const handleTap = useCallback(
    (data: GestureData) => {
      if (disabled) return;

      if (enableHapticFeedback && hasTouch && deviceInfo.supportsHaptic) {
        haptic.selection();
      }

      if (enableVisualFeedback && !shouldReduceAnimations) {
        const feedback = {
          id: `tap-${Date.now()}-${Math.random()}`,
          x: data.position.x,
          y: data.position.y,
          type: 'tap',
          timestamp: Date.now(),
        };

        setVisualFeedbacks((prev) => [...prev, feedback]);
        setTimeout(() => {
          setVisualFeedbacks((prev) =>
            prev.filter((f) => f.id !== feedback.id)
          );
        }, 300);
      }

      onTap?.(data);
    },
    [
      disabled,
      enableHapticFeedback,
      enableVisualFeedback,
      hasTouch,
      deviceInfo.supportsHaptic,
      shouldReduceAnimations,
      onTap,
    ]
  );

  const handleDoubleTap = useCallback(
    (data: GestureData) => {
      if (disabled) return;

      if (enableHapticFeedback && hasTouch && deviceInfo.supportsHaptic) {
        haptic.impact();
      }

      if (enableVisualFeedback && !shouldReduceAnimations) {
        const feedback = {
          id: `double-tap-${Date.now()}-${Math.random()}`,
          x: data.position.x,
          y: data.position.y,
          type: 'double-tap',
          timestamp: Date.now(),
        };

        setVisualFeedbacks((prev) => [...prev, feedback]);
        setTimeout(() => {
          setVisualFeedbacks((prev) =>
            prev.filter((f) => f.id !== feedback.id)
          );
        }, 400);
      }

      onDoubleTap?.(data);
    },
    [
      disabled,
      enableHapticFeedback,
      enableVisualFeedback,
      hasTouch,
      deviceInfo.supportsHaptic,
      shouldReduceAnimations,
      onDoubleTap,
    ]
  );

  const handleLongPress = useCallback(
    (data: GestureData) => {
      if (disabled) return;

      if (enableHapticFeedback && hasTouch && deviceInfo.supportsHaptic) {
        haptic.heavy();
      }

      if (enableVisualFeedback && !shouldReduceAnimations) {
        const feedback = {
          id: `long-press-${Date.now()}-${Math.random()}`,
          x: data.position.x,
          y: data.position.y,
          type: 'long-press',
          timestamp: Date.now(),
        };

        setVisualFeedbacks((prev) => [...prev, feedback]);
        setTimeout(() => {
          setVisualFeedbacks((prev) =>
            prev.filter((f) => f.id !== feedback.id)
          );
        }, 600);
      }

      onLongPress?.(data);
    },
    [
      disabled,
      enableHapticFeedback,
      enableVisualFeedback,
      hasTouch,
      deviceInfo.supportsHaptic,
      shouldReduceAnimations,
      onLongPress,
    ]
  );

  const handlePinch = useCallback(
    (data: GestureData) => {
      if (disabled) return;

      // Enhanced haptic feedback for pinch gestures
      if (
        enableHapticFeedback &&
        hasTouch &&
        deviceInfo.supportsHaptic &&
        data.scale
      ) {
        const scaleChange = Math.abs(data.scale - 1);
        if (scaleChange > 0.3) {
          haptic.light();
        }
      }

      if (enableVisualFeedback && !shouldReduceAnimations && data.scale) {
        const feedback = {
          id: `pinch-${Date.now()}-${Math.random()}`,
          x: data.position.x,
          y: data.position.y,
          type: data.scale > 1 ? 'zoom-in' : 'zoom-out',
          timestamp: Date.now(),
        };

        setVisualFeedbacks((prev) => [...prev, feedback]);
        setTimeout(() => {
          setVisualFeedbacks((prev) =>
            prev.filter((f) => f.id !== feedback.id)
          );
        }, 200);
      }

      onPinch?.(data);
    },
    [
      disabled,
      enableHapticFeedback,
      enableVisualFeedback,
      hasTouch,
      deviceInfo.supportsHaptic,
      shouldReduceAnimations,
      onPinch,
    ]
  );

  const handlePan = useCallback(
    (data: GestureData) => {
      if (disabled) return;
      onPan?.(data);
    },
    [disabled, onPan]
  );

  const handleSwipe = useCallback(
    (data: GestureData) => {
      if (disabled) return;

      if (enableHapticFeedback && hasTouch && deviceInfo.supportsHaptic) {
        haptic.light();
      }

      if (enableVisualFeedback && !shouldReduceAnimations && data.direction) {
        const feedback = {
          id: `swipe-${Date.now()}-${Math.random()}`,
          x: data.position.x,
          y: data.position.y,
          type: `swipe-${data.direction}`,
          timestamp: Date.now(),
        };

        setVisualFeedbacks((prev) => [...prev, feedback]);
        setTimeout(() => {
          setVisualFeedbacks((prev) =>
            prev.filter((f) => f.id !== feedback.id)
          );
        }, 400);
      }

      onSwipe?.(data);
    },
    [
      disabled,
      enableHapticFeedback,
      enableVisualFeedback,
      hasTouch,
      deviceInfo.supportsHaptic,
      shouldReduceAnimations,
      onSwipe,
    ]
  );

  const handleRotate = useCallback(
    (data: GestureData) => {
      if (disabled) return;

      // Haptic feedback for significant rotation
      if (
        enableHapticFeedback &&
        data.rotation &&
        Math.abs(data.rotation) > 15
      ) {
        haptic.light();
      }

      onRotate?.(data);
    },
    [disabled, enableHapticFeedback, onRotate]
  );

  // Initialize touch gestures with mobile-optimized thresholds
  const {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    isGestureActive,
  } = useTouchGestures(
    {
      onTap: handleTap,
      onDoubleTap: handleDoubleTap,
      onLongPress: handleLongPress,
      onPinch: handlePinch,
      onPan: handlePan,
      onSwipe: handleSwipe,
      onRotate: handleRotate,
    },
    {
      tapThreshold: gestureThreshold.tap || (isMobile ? 15 : 10),
      longPressDelay: gestureThreshold.longPress || (isMobile ? 600 : 500),
      pinchThreshold: gestureThreshold.pinch || (isMobile ? 15 : 10),
      swipeThreshold: gestureThreshold.swipe || (isMobile ? 40 : 50),
      swipeVelocityThreshold: isMobile ? 0.3 : 0.5,
      doubleTapDelay: isMobile ? 400 : 300,
      doubleTapDistanceThreshold: isMobile ? 40 : 30,
    }
  );

  // Visual feedback for gestures
  useEffect(() => {
    if (!enableVisualFeedback || !containerRef.current) return;

    const container = containerRef.current;

    if (isGestureActive) {
      container.classList.add('gesture-active');
    } else {
      container.classList.remove('gesture-active');
    }
  }, [isGestureActive, enableVisualFeedback]);

  // Don't render gesture recognition on non-touch devices
  if (!hasTouch && !isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'gesture-recognizer',
        'relative',
        'touch-none', // Prevent default touch behaviors
        isGestureActive && enableVisualFeedback && 'gesture-active',
        disabled && 'pointer-events-none',
        className
      )}
      onTouchStart={disabled ? undefined : handleTouchStart}
      onTouchMove={disabled ? undefined : handleTouchMove}
      onTouchEnd={disabled ? undefined : handleTouchEnd}
      onTouchCancel={disabled ? undefined : handleTouchCancel}
      style={{
        touchAction: 'none', // Prevent browser touch handling
        userSelect: 'none', // Prevent text selection
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      {children}

      {/* Enhanced visual feedback overlay */}
      {enableVisualFeedback && !shouldReduceAnimations && (
        <div className="absolute inset-0 pointer-events-none z-40">
          {/* Individual gesture feedback */}
          {visualFeedbacks.map((feedback) => (
            <div
              key={feedback.id}
              className={cn(
                'absolute rounded-full border-2 pointer-events-none',
                feedback.type === 'tap' &&
                  'w-8 h-8 border-primary bg-primary/20 animate-ping',
                feedback.type === 'double-tap' &&
                  'w-12 h-12 border-secondary bg-secondary/20 animate-pulse',
                feedback.type === 'long-press' &&
                  'w-16 h-16 border-accent bg-accent/20 animate-bounce',
                feedback.type === 'zoom-in' &&
                  'w-10 h-10 border-green-500 bg-green-500/20 animate-ping',
                feedback.type === 'zoom-out' &&
                  'w-6 h-6 border-red-500 bg-red-500/20 animate-ping',
                feedback.type.startsWith('swipe-') &&
                  'w-8 h-8 border-purple-500 bg-purple-500/20 animate-pulse'
              )}
              style={{
                left:
                  feedback.x -
                  (feedback.type === 'long-press'
                    ? 32
                    : feedback.type === 'double-tap'
                      ? 24
                      : 16),
                top:
                  feedback.y -
                  (feedback.type === 'long-press'
                    ? 32
                    : feedback.type === 'double-tap'
                      ? 24
                      : 16),
              }}
            />
          ))}

          {/* Active gesture background */}
          {isGestureActive && (
            <div className="absolute inset-0 bg-primary/5 rounded-lg animate-pulse" />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * SwipeableContainer - Specialized container for swipe gestures
 * Provides visual indicators for swipe directions
 */
interface SwipeableContainerProps {
  children: React.ReactNode;
  className?: string;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  showIndicators?: boolean;
  disabled?: boolean;
}

export function SwipeableContainer({
  children,
  className,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  showIndicators = true,
  disabled = false,
}: SwipeableContainerProps) {
  const handleSwipe = useCallback(
    (data: GestureData) => {
      if (disabled || !data.direction) return;

      switch (data.direction) {
        case 'left':
          onSwipeLeft?.();
          break;
        case 'right':
          onSwipeRight?.();
          break;
        case 'up':
          onSwipeUp?.();
          break;
        case 'down':
          onSwipeDown?.();
          break;
      }
    },
    [disabled, onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown]
  );

  return (
    <GestureRecognizer
      className={cn('swipeable-container', className)}
      onSwipe={handleSwipe}
      disabled={disabled}
      enableVisualFeedback={false}
    >
      <div className="relative">
        {children}

        {/* Swipe indicators */}
        {showIndicators && !disabled && (
          <>
            {onSwipeLeft && (
              <div className="swipe-indicator left">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </div>
            )}

            {onSwipeRight && (
              <div className="swipe-indicator right">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </div>
            )}
          </>
        )}
      </div>
    </GestureRecognizer>
  );
}

/**
 * PinchZoomContainer - Specialized container for pinch-to-zoom gestures
 */
interface PinchZoomContainerProps {
  children: React.ReactNode;
  className?: string;
  onZoom?: (scale: number, center: { x: number; y: number }) => void;
  minScale?: number;
  maxScale?: number;
  disabled?: boolean;
}

export function PinchZoomContainer({
  children,
  className,
  onZoom,
  minScale = 0.5,
  maxScale = 3.0,
  disabled = false,
}: PinchZoomContainerProps) {
  const currentScale = useRef(1);

  const handlePinch = useCallback(
    (data: GestureData) => {
      if (disabled || !data.scale) return;

      const newScale = Math.max(
        minScale,
        Math.min(maxScale, currentScale.current * data.scale)
      );

      if (newScale !== currentScale.current) {
        currentScale.current = newScale;
        onZoom?.(newScale, data.position);
      }
    },
    [disabled, minScale, maxScale, onZoom]
  );

  return (
    <GestureRecognizer
      className={cn('pinch-zoom-container', className)}
      onPinch={handlePinch}
      disabled={disabled}
      enableVisualFeedback={false}
    >
      {children}
    </GestureRecognizer>
  );
}
