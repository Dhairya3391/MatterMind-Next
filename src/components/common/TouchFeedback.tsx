'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { cn } from '@/lib/utils';

interface TouchPoint {
  id: string;
  x: number;
  y: number;
  timestamp: number;
}

interface TouchFeedbackProps {
  enabled?: boolean;
  duration?: number;
  size?: number;
  color?: string;
  className?: string;
}

/**
 * TouchFeedback - Visual feedback for touch interactions
 * Shows touch points and gestures on the screen
 *
 * Requirements: 9.1, 9.3
 */
export function TouchFeedback({
  enabled = true,
  duration = 500,
  size = 40,
  color = 'rgba(255, 255, 255, 0.5)',
  className,
}: TouchFeedbackProps) {
  const [touchPoints, setTouchPoints] = useState<TouchPoint[]>([]);
  const { isMobile, isTablet } = useBreakpoint();

  // Handle touch start
  const handleTouchStart = useCallback((e: TouchEvent) => {
    const newPoints = Array.from(e.touches).map((touch) => ({
      id: `touch-${touch.identifier}-${Date.now()}`,
      x: touch.clientX,
      y: touch.clientY,
      timestamp: Date.now(),
    }));

    setTouchPoints((prev) => [...prev, ...newPoints]);
  }, []);

  // Handle touch move
  const handleTouchMove = useCallback((e: TouchEvent) => {
    const updatedPoints = Array.from(e.touches).map((touch) => ({
      id: `touch-${touch.identifier}-${Date.now()}`,
      x: touch.clientX,
      y: touch.clientY,
      timestamp: Date.now(),
    }));

    setTouchPoints(updatedPoints);
  }, []);

  // Handle touch end
  const handleTouchEnd = useCallback(() => {
    // Clear touch points after animation duration
    setTimeout(() => {
      setTouchPoints([]);
    }, duration);
  }, [duration]);

  // Add event listeners
  useEffect(() => {
    if (!enabled) return;

    document.addEventListener('touchstart', handleTouchStart);
    document.addEventListener('touchmove', handleTouchMove);
    document.addEventListener('touchend', handleTouchEnd);
    document.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [enabled, handleTouchStart, handleTouchMove, handleTouchEnd]);

  // Clean up old touch points
  useEffect(() => {
    if (touchPoints.length === 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setTouchPoints((prev) =>
        prev.filter((point) => now - point.timestamp < duration)
      );
    }, duration / 2);

    return () => clearInterval(interval);
  }, [touchPoints, duration]);

  // Only show on touch devices
  if (!isMobile && !isTablet) {
    return null;
  }

  // Don't render if disabled
  if (!enabled) {
    return null;
  }

  return (
    <div className={cn('fixed inset-0 pointer-events-none z-50', className)}>
      <AnimatePresence>
        {touchPoints.map((point) => (
          <motion.div
            key={point.id}
            className="absolute rounded-full"
            style={{
              left: point.x - size / 2,
              top: point.y - size / 2,
              width: size,
              height: size,
              backgroundColor: color,
            }}
            initial={{ opacity: 0.8, scale: 0.5 }}
            animate={{ opacity: 0, scale: 1.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration / 1000 }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
