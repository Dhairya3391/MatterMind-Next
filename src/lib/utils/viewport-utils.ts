/**
 * Viewport utility functions for canvas positioning
 */

import { viewportManager } from '@/lib/services/viewport-manager';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import type { Position } from '@/lib/types/physics';

/**
 * Get the current viewport center in world coordinates
 */
export function getViewportCenter(): Position {
  try {
    type Viewport = {
      x: number;
      y: number;
      width: number;
      height: number;
      scale: number;
    };
    const getViewport = (
      canvasRenderingService as unknown as { getViewport?: () => Viewport }
    ).getViewport;
    if (typeof getViewport === 'function') {
      const vp = getViewport();
      if (vp) return { x: vp.x, y: vp.y };
    }
  } catch {}
  const state = viewportManager.getViewportState();
  return { x: state.center.x, y: state.center.y };
}

/**
 * Get the viewport bounds in world coordinates
 */
export function getViewportBounds() {
  try {
    type Viewport = {
      x: number;
      y: number;
      width: number;
      height: number;
      scale: number;
    };
    const getViewport = (
      canvasRenderingService as unknown as { getViewport?: () => Viewport }
    ).getViewport;
    if (typeof getViewport === 'function') {
      const vp = getViewport();
      if (vp) {
        const halfWidth = vp.width / (2 * vp.scale);
        const halfHeight = vp.height / (2 * vp.scale);
        return {
          left: vp.x - halfWidth,
          right: vp.x + halfWidth,
          top: vp.y - halfHeight,
          bottom: vp.y + halfHeight,
          width: vp.width / vp.scale,
          height: vp.height / vp.scale,
          center: { x: vp.x, y: vp.y },
        };
      }
    }
  } catch {}
  return viewportManager.getViewportBounds();
}

/**
 * Check if a position is within the viewport bounds
 */
export function isPositionInViewport(
  position: Position,
  margin: number = 0
): boolean {
  const bounds = getViewportBounds();

  return (
    position.x >= bounds.left - margin &&
    position.x <= bounds.right + margin &&
    position.y >= bounds.top - margin &&
    position.y <= bounds.bottom + margin
  );
}

/**
 * Clamp a position to be within viewport bounds
 */
export function clampPositionToViewport(
  position: Position,
  objectSize: { width: number; height: number } = { width: 50, height: 50 }
): Position {
  const bounds = getViewportBounds();

  // Account for object size so it doesn't go partially outside
  const halfWidth = objectSize.width / 2;
  const halfHeight = objectSize.height / 2;

  return {
    x: Math.max(
      bounds.left + halfWidth,
      Math.min(bounds.right - halfWidth, position.x)
    ),
    y: Math.max(
      bounds.top + halfHeight,
      Math.min(bounds.bottom - halfHeight, position.y)
    ),
  };
}

/**
 * Get a safe default position for object creation
 * This ensures objects are created within the visible viewport
 */
export function getDefaultObjectPosition(
  objectSize: { width: number; height: number } = { width: 50, height: 50 }
): Position {
  const center = getViewportCenter();

  // Ensure the position is within viewport bounds
  return clampPositionToViewport(center, objectSize);
}
