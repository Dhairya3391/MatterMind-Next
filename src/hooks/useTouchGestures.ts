'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { GestureType, type GestureData } from '@/lib/types/ui';
import type { Position } from '@/lib/types/physics';
import { haptic } from '@/lib/utils/haptic';
import { useUIStore } from '@/lib/stores/ui-store';

/**
 * Touch gesture recognition configuration
 */
interface GestureConfig {
  longPressDelay: number;
  tapThreshold: number;
  pinchThreshold: number;
  swipeThreshold: number;
  swipeVelocityThreshold: number;
  doubleTapDelay: number;
  doubleTapDistanceThreshold: number;
}

/**
 * Touch state for tracking multiple touches
 */
interface TouchState {
  id: number;
  startPosition: Position;
  currentPosition: Position;
  startTime: number;
}

/**
 * Gesture callbacks
 */
interface GestureCallbacks {
  onTap?: (data: GestureData) => void;
  onDoubleTap?: (data: GestureData) => void;
  onLongPress?: (data: GestureData) => void;
  onPinch?: (data: GestureData) => void;
  onPan?: (data: GestureData) => void;
  onSwipe?: (data: GestureData) => void;
  onRotate?: (data: GestureData) => void;
}

/**
 * Default gesture configuration
 */
const DEFAULT_CONFIG: GestureConfig = {
  longPressDelay: 500,
  tapThreshold: 10,
  pinchThreshold: 10,
  swipeThreshold: 50,
  swipeVelocityThreshold: 0.5,
  doubleTapDelay: 300,
  doubleTapDistanceThreshold: 30,
};

/**
 * Custom hook for touch gesture recognition
 * Handles multi-touch gestures including tap, double tap, long press, pinch, pan, swipe, and rotate
 * Optimized for mobile devices with haptic feedback and performance considerations
 *
 * Requirements: 9.1, 9.4
 */
export function useTouchGestures(
  callbacks: GestureCallbacks,
  config: Partial<GestureConfig> = {}
) {
  const gestureConfig = { ...DEFAULT_CONFIG, ...config };
  const touchesRef = useRef<Map<number, TouchState>>(new Map());
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastPinchDistanceRef = useRef<number>(0);
  const lastPinchAngleRef = useRef<number>(0);
  const [isGestureActive, setIsGestureActive] = useState(false);

  // Track last tap for double tap detection
  const lastTapRef = useRef<{
    time: number;
    position: Position;
  }>({
    time: 0,
    position: { x: 0, y: 0 },
  });

  // Get reduced animations setting from UI store (currently unused but kept for future use)
  // const reducedAnimations = useUIStore((state) => state.reducedAnimations);

  // Calculate distance between two points
  const getDistance = useCallback((pos1: Position, pos2: Position): number => {
    const dx = pos2.x - pos1.x;
    const dy = pos2.y - pos1.y;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  // Calculate angle between two points (for rotation gesture)
  const getAngle = useCallback((pos1: Position, pos2: Position): number => {
    return Math.atan2(pos2.y - pos1.y, pos2.x - pos1.x) * (180 / Math.PI);
  }, []);

  // Calculate center point between two touches
  const getCenterPoint = useCallback(
    (touch1: TouchState, touch2: TouchState): Position => {
      return {
        x: (touch1.currentPosition.x + touch2.currentPosition.x) / 2,
        y: (touch1.currentPosition.y + touch2.currentPosition.y) / 2,
      };
    },
    []
  );

  // Calculate velocity between two positions over time
  const getVelocity = useCallback(
    (startPos: Position, endPos: Position, timeMs: number): Position => {
      const dx = endPos.x - startPos.x;
      const dy = endPos.y - startPos.y;
      const time = Math.max(timeMs, 1); // Prevent division by zero

      return {
        x: dx / time,
        y: dy / time,
      };
    },
    []
  );

  // Determine swipe direction
  const getSwipeDirection = useCallback(
    (
      startPos: Position,
      endPos: Position
    ): 'up' | 'down' | 'left' | 'right' => {
      const dx = endPos.x - startPos.x;
      const dy = endPos.y - startPos.y;

      if (Math.abs(dx) > Math.abs(dy)) {
        return dx > 0 ? 'right' : 'left';
      } else {
        return dy > 0 ? 'down' : 'up';
      }
    },
    []
  );

  // Clear long press timer
  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  // Handle touch start
  const handleTouchStart = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();
      setIsGestureActive(true);

      const touches = Array.from(event.touches);
      const currentTime = Date.now();

      // Update touch states
      touches.forEach((touch) => {
        const position: Position = {
          x: touch.clientX,
          y: touch.clientY,
        };

        touchesRef.current.set(touch.identifier, {
          id: touch.identifier,
          startPosition: position,
          currentPosition: position,
          startTime: currentTime,
        });
      });

      // Handle single touch - start long press timer
      if (touches.length === 1) {
        const touch = touches[0];
        const position: Position = {
          x: touch.clientX,
          y: touch.clientY,
        };

        longPressTimerRef.current = setTimeout(() => {
          if (callbacks.onLongPress) {
            haptic.medium();
            callbacks.onLongPress({
              type: GestureType.LONG_PRESS,
              position,
            });
          }
        }, gestureConfig.longPressDelay);
      } else {
        // Multiple touches - clear long press timer
        clearLongPressTimer();
      }

      // Handle two touches - initialize pinch and rotation
      if (touches.length === 2) {
        const [touch1, touch2] = touches;
        const pos1: Position = { x: touch1.clientX, y: touch1.clientY };
        const pos2: Position = { x: touch2.clientX, y: touch2.clientY };

        lastPinchDistanceRef.current = getDistance(pos1, pos2);
        lastPinchAngleRef.current = getAngle(pos1, pos2);
      }
    },
    [
      callbacks,
      gestureConfig.longPressDelay,
      clearLongPressTimer,
      getDistance,
      getAngle,
    ]
  );

  // Handle touch move
  const handleTouchMove = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();

      const touches = Array.from(event.touches);
      const currentTime = Date.now();

      // Update current positions
      touches.forEach((touch) => {
        const touchState = touchesRef.current.get(touch.identifier);
        if (touchState) {
          touchState.currentPosition = {
            x: touch.clientX,
            y: touch.clientY,
          };
        }
      });

      // Clear long press timer on movement
      const touchStates = Array.from(touchesRef.current.values());
      if (touchStates.length === 1) {
        const touchState = touchStates[0];
        const distance = getDistance(
          touchState.startPosition,
          touchState.currentPosition
        );

        if (distance > gestureConfig.tapThreshold) {
          clearLongPressTimer();

          // Handle single touch pan
          if (callbacks.onPan) {
            const timeDiff = currentTime - touchState.startTime;
            const velocity = getVelocity(
              touchState.startPosition,
              touchState.currentPosition,
              timeDiff
            );

            callbacks.onPan({
              type: GestureType.PAN,
              position: touchState.currentPosition,
              velocity,
            });
          }
        }
      }

      // Handle two-touch pinch and rotate gestures
      if (touches.length === 2) {
        const [touch1, touch2] = touches;
        const pos1: Position = { x: touch1.clientX, y: touch1.clientY };
        const pos2: Position = { x: touch2.clientX, y: touch2.clientY };

        const currentDistance = getDistance(pos1, pos2);
        const distanceDiff = Math.abs(
          currentDistance - lastPinchDistanceRef.current
        );

        const currentAngle = getAngle(pos1, pos2);
        const angleDiff = Math.abs(currentAngle - lastPinchAngleRef.current);

        const centerPoint = getCenterPoint(
          { ...touchStates[0], currentPosition: pos1 },
          { ...touchStates[1], currentPosition: pos2 }
        );

        // Handle pinch gesture with improved sensitivity
        if (
          distanceDiff > gestureConfig.pinchThreshold &&
          lastPinchDistanceRef.current > 0
        ) {
          if (callbacks.onPinch) {
            const scale = currentDistance / lastPinchDistanceRef.current;

            // Smooth out scale changes to prevent jitter
            const smoothedScale =
              scale > 1
                ? Math.min(scale, 1.5) // Limit zoom in speed
                : Math.max(scale, 0.5); // Limit zoom out speed

            callbacks.onPinch({
              type: GestureType.PINCH,
              position: centerPoint,
              scale: smoothedScale,
              distance: currentDistance,
              deltaDistance: currentDistance - lastPinchDistanceRef.current,
            });

            // Provide haptic feedback for significant pinch changes
            if (Math.abs(smoothedScale - 1) > 0.15) {
              haptic.light();
            }
          }

          lastPinchDistanceRef.current = currentDistance;
        }

        // Handle rotation gesture with improved threshold
        if (angleDiff > 8 && callbacks.onRotate) {
          const rotation = currentAngle - lastPinchAngleRef.current;

          // Normalize rotation to prevent large jumps
          let normalizedRotation = rotation;
          if (Math.abs(rotation) > 180) {
            normalizedRotation = rotation > 0 ? rotation - 360 : rotation + 360;
          }

          callbacks.onRotate({
            type: GestureType.ROTATE,
            position: centerPoint,
            rotation: normalizedRotation,
            angle: currentAngle,
          });

          // Provide haptic feedback for rotation
          if (Math.abs(normalizedRotation) > 15) {
            haptic.light();
          }

          lastPinchAngleRef.current = currentAngle;
        }
      }
    },
    [
      callbacks,
      gestureConfig.tapThreshold,
      gestureConfig.pinchThreshold,
      clearLongPressTimer,
      getDistance,
      getVelocity,
      getCenterPoint,
      getAngle,
    ]
  );

  // Handle touch end
  const handleTouchEnd = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();

      const currentTime = Date.now();
      const remainingTouches = Array.from(event.touches);
      const endedTouches = Array.from(event.changedTouches);

      // Process ended touches
      endedTouches.forEach((touch) => {
        const touchState = touchesRef.current.get(touch.identifier);
        if (!touchState) return;

        const endPosition: Position = {
          x: touch.clientX,
          y: touch.clientY,
        };

        const distance = getDistance(touchState.startPosition, endPosition);
        const timeDiff = currentTime - touchState.startTime;
        const velocity = getVelocity(
          touchState.startPosition,
          endPosition,
          timeDiff
        );

        // Check for tap gesture
        if (
          distance <= gestureConfig.tapThreshold &&
          timeDiff < gestureConfig.longPressDelay &&
          remainingTouches.length === 0
        ) {
          // Check for double tap
          const timeSinceLastTap = currentTime - lastTapRef.current.time;
          const distanceFromLastTap = getDistance(
            lastTapRef.current.position,
            endPosition
          );

          if (
            timeSinceLastTap < gestureConfig.doubleTapDelay &&
            distanceFromLastTap < gestureConfig.doubleTapDistanceThreshold &&
            callbacks.onDoubleTap
          ) {
            // Double tap detected
            haptic.medium();
            callbacks.onDoubleTap({
              type: GestureType.DOUBLE_TAP,
              position: endPosition,
            });

            // Reset last tap to prevent triple-tap being detected as another double-tap
            lastTapRef.current = {
              time: 0,
              position: { x: 0, y: 0 },
            };
          } else if (callbacks.onTap) {
            // Single tap detected
            haptic.light();
            callbacks.onTap({
              type: GestureType.TAP,
              position: endPosition,
            });

            // Update last tap for double tap detection
            lastTapRef.current = {
              time: currentTime,
              position: endPosition,
            };
          }
        }

        // Check for swipe gesture
        if (
          distance > gestureConfig.swipeThreshold &&
          (Math.abs(velocity.x) > gestureConfig.swipeVelocityThreshold ||
            Math.abs(velocity.y) > gestureConfig.swipeVelocityThreshold)
        ) {
          if (callbacks.onSwipe) {
            haptic.light();
            callbacks.onSwipe({
              type: GestureType.SWIPE,
              position: endPosition,
              velocity,
              direction: getSwipeDirection(
                touchState.startPosition,
                endPosition
              ),
            });
          }
        }

        // Remove ended touch from tracking
        touchesRef.current.delete(touch.identifier);
      });

      // Clear timers and reset state if no touches remain
      if (remainingTouches.length === 0) {
        clearLongPressTimer();
        setIsGestureActive(false);
        touchesRef.current.clear();
        lastPinchDistanceRef.current = 0;
        lastPinchAngleRef.current = 0;
      }
    },
    [
      callbacks,
      gestureConfig.tapThreshold,
      gestureConfig.longPressDelay,
      gestureConfig.swipeThreshold,
      gestureConfig.swipeVelocityThreshold,
      gestureConfig.doubleTapDelay,
      gestureConfig.doubleTapDistanceThreshold,
      clearLongPressTimer,
      getDistance,
      getVelocity,
      getSwipeDirection,
    ]
  );

  // Handle touch cancel (when touch is interrupted)
  const handleTouchCancel = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();

      // Clear all touch states and timers
      clearLongPressTimer();
      setIsGestureActive(false);
      touchesRef.current.clear();
      lastPinchDistanceRef.current = 0;
      lastPinchAngleRef.current = 0;
    },
    [clearLongPressTimer]
  );

  // Effect to detect device capabilities
  useEffect(() => {
    // Check if device supports touch events
    const isTouchDevice =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;

    // Check if device supports haptic feedback (currently unused but kept for future use)
    // const hasHapticFeedback = haptic.isSupported();

    // Update UI store with device capabilities
    const { setSafeAreaEnabled } = useUIStore.getState();
    setSafeAreaEnabled(isTouchDevice);

    // Detect iOS devices for special handling
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;

    // Apply iOS-specific optimizations if needed
    if (isIOS) {
      // Prevent elastic scrolling on iOS
      document.body.style.overscrollBehavior = 'none';

      // Add iOS-specific class for styling
      document.documentElement.classList.add('ios-device');
    }

    return () => {
      // Clean up iOS-specific changes
      if (isIOS) {
        document.body.style.overscrollBehavior = '';
        document.documentElement.classList.remove('ios-device');
      }
    };
  }, []);

  // Cleanup function
  const cleanup = useCallback(() => {
    clearLongPressTimer();
    touchesRef.current.clear();
    lastPinchDistanceRef.current = 0;
    lastPinchAngleRef.current = 0;
    setIsGestureActive(false);
  }, [clearLongPressTimer]);

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleTouchCancel,
    isGestureActive,
    cleanup,
  };
}
