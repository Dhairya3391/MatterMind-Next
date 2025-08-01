/**
 * Tests for viewport utility functions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getViewportCenter,
  getViewportBounds,
  isPositionInViewport,
  clampPositionToViewport,
  getDefaultObjectPosition,
} from '../viewport-utils';
import { canvasRenderingService } from '@/lib/services/canvas-rendering-service';

// Mock the canvas rendering service
vi.mock('@/lib/services/canvas-rendering-service', () => ({
  canvasRenderingService: {
    getViewport: vi.fn(),
  },
}));

describe('Viewport Utils', () => {
  const mockViewport = {
    x: 400,
    y: 300,
    width: 800,
    height: 600,
    scale: 1,
    minScale: 0.1,
    maxScale: 5,
  };

  beforeEach(() => {
    vi.mocked(canvasRenderingService.getViewport).mockReturnValue(mockViewport);
  });

  describe('getViewportCenter', () => {
    it('should return the viewport center position', () => {
      const center = getViewportCenter();
      expect(center).toEqual({ x: 400, y: 300 });
    });
  });

  describe('getViewportBounds', () => {
    it('should calculate viewport bounds correctly', () => {
      const bounds = getViewportBounds();

      expect(bounds).toEqual({
        left: 0, // 400 - 800/2
        right: 800, // 400 + 800/2
        top: 0, // 300 - 600/2
        bottom: 600, // 300 + 600/2
        width: 800,
        height: 600,
        center: { x: 400, y: 300 },
      });
    });

    it('should handle scaled viewport correctly', () => {
      const scaledViewport = { ...mockViewport, scale: 2 };
      vi.mocked(canvasRenderingService.getViewport).mockReturnValue(
        scaledViewport
      );

      const bounds = getViewportBounds();

      expect(bounds).toEqual({
        left: 200, // 400 - 800/(2*2)
        right: 600, // 400 + 800/(2*2)
        top: 150, // 300 - 600/(2*2)
        bottom: 450, // 300 + 600/(2*2)
        width: 400, // 800/2
        height: 300, // 600/2
        center: { x: 400, y: 300 },
      });
    });
  });

  describe('isPositionInViewport', () => {
    it('should return true for positions within viewport', () => {
      expect(isPositionInViewport({ x: 400, y: 300 })).toBe(true);
      expect(isPositionInViewport({ x: 100, y: 100 })).toBe(true);
      expect(isPositionInViewport({ x: 700, y: 500 })).toBe(true);
    });

    it('should return false for positions outside viewport', () => {
      expect(isPositionInViewport({ x: -100, y: 300 })).toBe(false);
      expect(isPositionInViewport({ x: 900, y: 300 })).toBe(false);
      expect(isPositionInViewport({ x: 400, y: -100 })).toBe(false);
      expect(isPositionInViewport({ x: 400, y: 700 })).toBe(false);
    });

    it('should handle margin correctly', () => {
      const margin = 50;
      expect(isPositionInViewport({ x: -30, y: 300 }, margin)).toBe(true);
      expect(isPositionInViewport({ x: -60, y: 300 }, margin)).toBe(false);
    });
  });

  describe('clampPositionToViewport', () => {
    it('should not modify positions already within viewport', () => {
      const position = { x: 400, y: 300 };
      const clamped = clampPositionToViewport(position);
      expect(clamped).toEqual(position);
    });

    it('should clamp positions outside viewport bounds', () => {
      const objectSize = { width: 50, height: 50 };

      // Test left boundary
      expect(clampPositionToViewport({ x: -100, y: 300 }, objectSize)).toEqual({
        x: 25, // left bound (0) + half width (25)
        y: 300,
      });

      // Test right boundary
      expect(clampPositionToViewport({ x: 900, y: 300 }, objectSize)).toEqual({
        x: 775, // right bound (800) - half width (25)
        y: 300,
      });

      // Test top boundary
      expect(clampPositionToViewport({ x: 400, y: -100 }, objectSize)).toEqual({
        x: 400,
        y: 25, // top bound (0) + half height (25)
      });

      // Test bottom boundary
      expect(clampPositionToViewport({ x: 400, y: 700 }, objectSize)).toEqual({
        x: 400,
        y: 575, // bottom bound (600) - half height (25)
      });
    });

    it('should handle different object sizes', () => {
      const largeObjectSize = { width: 100, height: 100 };

      expect(
        clampPositionToViewport({ x: -100, y: 300 }, largeObjectSize)
      ).toEqual({
        x: 50, // left bound (0) + half width (50)
        y: 300,
      });
    });
  });

  describe('getDefaultObjectPosition', () => {
    it('should return viewport center for default object size', () => {
      const position = getDefaultObjectPosition();
      expect(position).toEqual({ x: 400, y: 300 });
    });

    it('should clamp position if viewport center would place object outside bounds', () => {
      // Mock a viewport where center would place object outside bounds
      const smallViewport = {
        x: 10,
        y: 10,
        width: 100,
        height: 100,
        scale: 1,
        minScale: 0.1,
        maxScale: 5,
      };
      vi.mocked(canvasRenderingService.getViewport).mockReturnValue(
        smallViewport
      );

      const largeObjectSize = { width: 80, height: 80 };
      const position = getDefaultObjectPosition(largeObjectSize);

      // Viewport bounds: left: -40, right: 60, top: -40, bottom: 60
      // Object half size: 40, 40
      // Valid range: x: 0 to 20, y: 0 to 20
      expect(position.x).toBeGreaterThanOrEqual(0); // left bound + half width
      expect(position.x).toBeLessThanOrEqual(20); // right bound - half width
      expect(position.y).toBeGreaterThanOrEqual(0); // top bound + half height
      expect(position.y).toBeLessThanOrEqual(20); // bottom bound - half height
    });
  });
});
