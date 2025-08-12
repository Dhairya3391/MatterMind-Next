/**
 * Canvas Resize Handler Tests
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  CanvasResizeHandler,
  createCanvasResizeHandler,
} from '../canvas-resize-handler';

// Mock ResizeObserver
class MockResizeObserver {
  private callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  observe() {
    // Mock implementation
  }

  unobserve(_target: Element) {
    // Reference parameter to satisfy unused var rule
    void _target;
  }

  disconnect() {
    // Mock implementation
  }

  // Helper method to trigger resize
  trigger() {
    this.callback([], this);
  }
}

// Mock window.ResizeObserver
Object.defineProperty(window, 'ResizeObserver', {
  writable: true,
  configurable: true,
  value: MockResizeObserver,
});

// Mock devicePixelRatio
Object.defineProperty(window, 'devicePixelRatio', {
  writable: true,
  configurable: true,
  value: 2,
});

describe('CanvasResizeHandler', () => {
  let canvas: HTMLCanvasElement;
  let container: HTMLElement;
  let resizeHandler: CanvasResizeHandler;

  beforeEach(() => {
    // Create mock canvas
    canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;

    // Mock getContext
    const mockContext = {
      scale: vi.fn(),
    } satisfies Partial<CanvasRenderingContext2D>;
    vi.spyOn(canvas, 'getContext').mockReturnValue(
      mockContext as unknown as CanvasRenderingContext2D
    );

    // Create mock container
    container = document.createElement('div');

    // Mock getBoundingClientRect
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
      width: 800,
      height: 600,
      top: 0,
      left: 0,
      bottom: 600,
      right: 800,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    resizeHandler = createCanvasResizeHandler();
  });

  afterEach(() => {
    resizeHandler.dispose();
    vi.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize successfully with valid canvas and container', () => {
      const result = resizeHandler.initialize(canvas, container);

      expect(result.success).toBe(true);
    });

    it('should fail initialization without ResizeObserver support', () => {
      // Temporarily remove ResizeObserver
      const originalResizeObserver = window.ResizeObserver;
      delete (window as unknown as { ResizeObserver?: unknown }).ResizeObserver;

      const result = resizeHandler.initialize(canvas, container);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.code).toBe('RESIZE_OBSERVER_NOT_SUPPORTED');
      }

      // Restore ResizeObserver
      window.ResizeObserver = originalResizeObserver;
    });

    it('should handle multiple initialization calls', () => {
      const result1 = resizeHandler.initialize(canvas, container);
      const result2 = resizeHandler.initialize(canvas, container);

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
    });
  });

  describe('Resize Handling', () => {
    beforeEach(() => {
      resizeHandler.initialize(canvas, container);
    });

    it('should handle container size changes', () => {
      const resizeCallback = vi.fn();
      resizeHandler.addCallback(resizeCallback);

      // Mock new container size
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
        width: 1024,
        height: 768,
        top: 0,
        left: 0,
        bottom: 768,
        right: 1024,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      // Force update
      const result = resizeHandler.forceUpdate();

      expect(result.success).toBe(true);
      expect(canvas.width).toBe(1024 * 2); // With pixel ratio
      expect(canvas.height).toBe(768 * 2);
      expect(canvas.style.width).toBe('1024px');
      expect(canvas.style.height).toBe('768px');
    });

    it('should call resize callbacks', () => {
      const resizeCallback = vi.fn();
      resizeHandler.addCallback(resizeCallback);

      // Mock new container size
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
        width: 1024,
        height: 768,
        top: 0,
        left: 0,
        bottom: 768,
        right: 1024,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      // Force update
      resizeHandler.forceUpdate();

      expect(resizeCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          oldSize: { width: 800, height: 600 },
          newSize: { width: 1024, height: 768 },
          pixelRatio: 2,
        })
      );
    });

    it('should remove callbacks correctly', () => {
      const resizeCallback = vi.fn();
      const unsubscribe = resizeHandler.addCallback(resizeCallback);

      // Remove callback
      unsubscribe();

      // Mock new container size
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
        width: 1024,
        height: 768,
        top: 0,
        left: 0,
        bottom: 768,
        right: 1024,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      // Force update
      resizeHandler.forceUpdate();

      expect(resizeCallback).not.toHaveBeenCalled();
    });
  });

  describe('Configuration', () => {
    beforeEach(() => {
      resizeHandler.initialize(canvas, container);
    });

    it('should update configuration', () => {
      resizeHandler.updateConfig({
        maxPixelRatio: 1,
        debounceMs: 50,
      });

      // Mock new container size
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
        width: 1024,
        height: 768,
        top: 0,
        left: 0,
        bottom: 768,
        right: 1024,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      // Force update
      resizeHandler.forceUpdate();

      // Should use maxPixelRatio of 1
      expect(canvas.width).toBe(1024);
      expect(canvas.height).toBe(768);
    });

    it('should handle adaptive quality', () => {
      resizeHandler.updateConfig({
        enableAdaptiveQuality: true,
        qualityThreshold: 1, // 1M pixels
      });

      // Mock large container size (over threshold)
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
        width: 2000,
        height: 1500, // 3M pixels
        top: 0,
        left: 0,
        bottom: 1500,
        right: 2000,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      // Force update
      resizeHandler.forceUpdate();

      // Should reduce pixel ratio for large canvas
      expect(canvas.width).toBe(2000 * 2); // Reduced from devicePixelRatio
      expect(canvas.height).toBe(1500 * 2);
    });
  });

  describe('Size Queries', () => {
    beforeEach(() => {
      resizeHandler.initialize(canvas, container);
    });

    it('should return current canvas size', () => {
      const size = resizeHandler.getCurrentSize();

      expect(size).toEqual({
        width: 800 * 2, // With pixel ratio
        height: 600 * 2,
      });
    });

    it('should return container size', () => {
      const size = resizeHandler.getContainerSize();

      expect(size).toEqual({
        width: 800,
        height: 600,
      });
    });
  });

  describe('Cleanup', () => {
    it('should dispose resources properly', () => {
      resizeHandler.initialize(canvas, container);

      const resizeCallback = vi.fn();
      resizeHandler.addCallback(resizeCallback);

      resizeHandler.dispose();

      // Should not call callbacks after disposal
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
        width: 1024,
        height: 768,
        top: 0,
        left: 0,
        bottom: 768,
        right: 1024,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

      const result = resizeHandler.forceUpdate();

      expect(result.success).toBe(false);
      expect(resizeCallback).not.toHaveBeenCalled();
    });
  });

  describe('Utility Functions', () => {
    it('should create resize handler with factory function', () => {
      const handler = createCanvasResizeHandler({
        pixelRatio: 1,
        maxPixelRatio: 2,
      });

      expect(handler).toBeInstanceOf(CanvasResizeHandler);
    });
  });
});
