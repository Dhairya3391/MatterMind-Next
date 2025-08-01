/**
 * Viewport utility functions for canvas positioning
 */

import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';
import type { Position } from '@/lib/types/physics';

/**
 * Get the current viewport center in world coordinates
 */
export function getViewportCenter(): Position {
  const viewport = canvasRenderingService.getViewport();

  // The viewport center is at the viewport's x,y position
  // since the viewport coordinates represent the center point
  return {
    x: viewport.x,
    y: viewport.y,
  };
}

/**
 * Get the viewport bounds in world coordinates
 */
export function getViewportBounds() {
  const viewport = canvasRenderingService.getViewport();

  const halfWidth = viewport.width / (2 * viewport.scale);
  const halfHeight = viewport.height / (2 * viewport.scale);

  return {
    left: viewport.x - halfWidth,
    right: viewport.x + halfWidth,
    top: viewport.y - halfHeight,
    bottom: viewport.y + halfHeight,
    width: viewport.width / viewport.scale,
    height: viewport.height / viewport.scale,
    center: { x: viewport.x, y: viewport.y },
  };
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
